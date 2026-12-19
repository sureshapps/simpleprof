const $ = (selector) => document.querySelector(selector);
const form = $("form"),
  report = (message) => ($("#status").textContent = message);
let password,
  profile,
  pending = 0;
async function api(path, options = {}) {
  const response = await fetch("/api/" + path, {
    cache: "no-store",
    ...options,
    headers: { ...options.headers, Authorization: "Bearer " + password },
  });
  if (
    response.status === 400 &&
    response.headers.get("content-type")?.includes("application/json")
  ) {
    const { group, field, message } = await response.json();
    const input = controls.get(group + "/" + field);
    if (input) {
      input.closest("details").open = true;
      input.focus();
      input.scrollIntoView({ block: "center" });
    }
    throw Error(message);
  }
  if (!response.ok)
    throw Error(
      response.status === 401
        ? "Incorrect password"
        : response.status === 503 || response.status === 400
          ? await response.text()
          : "Request failed",
    );
  return response;
}
async function checkDatabase() {
  const output = $("#database");
  try {
    const response = await fetch("/api/status", { cache: "no-store" });
    const info = await response.json();
    const message = info.connected
      ? info.profile === "saved"
        ? "Reading saved profile"
        : "No profile saved yet"
      : info.message;
    output.textContent = [info.deployment, info.target, message].join(" · ");
    if (info.deployment === "preview")
      output.textContent +=
        ". This is a preview. Open the production editor to update the live site.";
  } catch {
    output.textContent =
      "Database check failed. Check that /api/status is deployed.";
  }
}
checkDatabase();
form.onsubmit = async (e) => {
  e.preventDefault();
  password = form.querySelector("input").value;
  try {
    const subscribers = await (await api("subscribers")).json();
    $("pre").textContent =
      subscribers.map((s) => s.email).join("\n") || "No subscribers yet";
    profile = await (await api("profile")).json();
    for (const [group, fields] of Object.entries(profile)) {
      const panel = document.createElement("details");
      panel.className = "glass";
      panel.open = group === "Profile";
      const title = document.createElement("summary");
      title.textContent = group;
      panel.append(title);
      if (group === "Charts") {
        const hint = document.createElement("p");
        hint.textContent =
          "Separate entries with commas. Enter five skills and five creativity categories (up to 24 characters each). Design shares must total 100. Use seven months (up to three characters each) with seven scores per role. All values are whole numbers from 0 to 100.";
        panel.append(hint);
      }
      for (const k of Object.keys(fields)) {
        if (group === "Profile" && ["Portrait image", "Logo image"].includes(k))
          continue;
        field(panel, group, k, fields);
      }
      if (group === "Personal images") {
        const hint = document.createElement("p");
        hint.textContent =
          "Clear the story background image to use the blue design. Use a transparent portrait to keep the layered story effect.";
        title.after(hint);
        for (const key of ["Portrait image", "Logo image"]) {
          field(panel, "Profile", key, profile.Profile);
        }
      }
      $("#fields").append(panel);
    }
    $("#fields").prepend(reelsEditor());
    form.reset();
    form.hidden = true;
    $("#editor").hidden = false;
  } catch (error) {
    $("output").textContent = error.message;
  }
};
const controls = new Map();
function field(panel, group, k, fields) {
  const label = document.createElement("label");
  label.textContent = k;
  const input = document.createElement(
    ["Story", "Details", "Bio"].includes(k)
      ? "textarea"
      : k === "Icon"
        ? "select"
        : "input",
  );
  if (k === "Icon")
    for (const name of [
      "ShoppingBag",
      "Crown",
      "Calendar",
      "Mic",
      "Shirt",
      "Plane",
      "Camera",
      "Heart",
      "Music",
      "BookOpen",
      "MapPin",
      "Video",
      "Link",
      "Globe",
      "Gift",
      "Star",
      "Coffee",
      "Mail",
    ])
      input.add(new Option(name, name));
  if (group === "Colors") input.type = "color";
  if (typeof fields[k] === "boolean") {
    input.type = "checkbox";
    input.checked = fields[k];
  } else input.value = fields[k];
  controls.set(group + "/" + k, input);
  label.append(input);
  panel.append(label);
  input.oninput = () => {
    fields[k] = typeof fields[k] === "boolean" ? input.checked : input.value;
    report("Unsaved changes");
  };
  if (group === "Social links" || k.endsWith("URL") || k.endsWith("image")) {
    input.onblur = () => normalizeLink(k, input);
  }
  if (!k.endsWith("image")) return;
  const img = document.createElement("img"),
    file = document.createElement("input");
  const logo = k === "Logo image";
  async function preview() {
    const path = input.value || (logo ? "/header-logo.webp" : "");
    if (logo && path) {
      img.hidden = true;
      try {
        const image = await loadProfileLogo(path);
        if ((input.value || "/header-logo.webp") !== path) return;
        img.referrerPolicy = "no-referrer";
        img.src = image.src;
        img.hidden = false;
      } catch {
        if (input.value === path)
          report(
            "Logo could not load. Upload a PNG, JPG or WebP file or use a direct image URL.",
          );
      }
      return;
    }
    img.hidden = !input.value;
    if (input.value) img.src = input.value;
    else img.removeAttribute("src");
  }
  if (k === "Background image")
    input.placeholder = "HTTPS URL or upload. Clear to show the animated mesh.";
  if (logo) {
    input.placeholder =
      "Upload, paste an HTTPS URL or enter a local image path";
    img.alt = "Logo preview";

    const reset = document.createElement("button");
    reset.type = "button";
    reset.textContent = "Restore default logo";
    reset.onclick = () => {
      if (file.disabled) return report("Wait for uploads to finish.");
      file.value = input.value = "";
      input.oninput();
      preview();
    };
    panel.append(reset);
  }
  input.onchange = () => {
    normalizeLink(k, input);
    preview();
  };
  preview();
  file.type = "file";
  file.accept = logo ? "image/png,image/jpeg,image/webp" : "image/*";
  file.setAttribute("aria-label", "Upload " + k);
  panel.append(img, file);
  file.onchange = async () => {
    if (!file.files.length) return;
    pending++;
    file.disabled = true;
    report("Uploading…");
    try {
      const bitmap = await createImageBitmap(file.files[0]);
      const canvas = document.createElement("canvas");
      const portrait = k === "Portrait image" || k === "Story portrait image";
      const png = logo || portrait;
      const limit = logo ? 512 : portrait ? 800 : 1800;
      const scale = Math.min(1, limit / Math.max(bitmap.width, bitmap.height));
      canvas.width = bitmap.width * scale;
      canvas.height = bitmap.height * scale;
      canvas
        .getContext("2d")
        .drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      bitmap.close();
      const body = new FormData();
      body.append(
        "image",
        await new Promise((resolve) =>
          canvas.toBlob(resolve, png ? "image/png" : "image/jpeg", 0.92),
        ),
        png ? "image.png" : "photo.jpg",
      );
      const { path } = await (
        await api("image", { method: "POST", body })
      ).json();
      input.value = path;
      input.oninput();
      preview();
    } catch (error) {
      report("Upload failed. " + error.message);
    } finally {
      pending--;
      file.disabled = false;
    }
  };
}
function normalizeLink(k, input) {
  let value = input.value.trim();
  if (k === "Logo image" && logoPath(value) !== value) value = logoPath(value);
  else if (k === "X" && /^@?[a-z0-9_]{1,15}$/i.test(value))
    value = "https://x.com/" + value.replace(/^@/, "");
  else if (k === "Contact URL" && /^[^\s@:]+@[^\s@]+\.[^\s@]+$/.test(value))
    value = "mailto:" + value;
  else if (/^[a-z0-9.-]+\.[a-z]{2,}(?:[/?#]|$)/i.test(value))
    value = "https://" + value;
  if (input.value !== value) {
    input.value = value;
    input.oninput();
  }
}
$("#save").onclick = async () => {
  if (pending) return report("Wait for uploads to finish.");
  const body = JSON.stringify(profile);
  const logo = profile.Profile["Logo image"];
  $("#save").disabled = true;
  report("Saving…");
  try {
    if (logo) {
      try {
        await loadProfileLogo(logo);
      } catch {
        controls.get("Profile/Logo image").focus();
        throw Error(
          "Logo could not load. Upload an image, check its URL or restore the default logo.",
        );
      }
    }
    await api("profile", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body,
    });
    const published = await fetch("/api/profile", { cache: "no-store" });
    if (
      !published.ok ||
      published.headers.get("X-Profile-Source") !== "saved" ||
      JSON.stringify(await published.json()) !== body
    )
      throw Error("Could not verify the live profile. Please retry.");
    checkDatabase();
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("profile");
      channel.postMessage("saved");
      channel.close();
    }
    report(
      body === JSON.stringify(profile)
        ? "Saved to live profile"
        : "Unsaved changes",
    );
  } catch (error) {
    report(error.message);
  } finally {
    $("#save").disabled = false;
  }
};

function reelsEditor() {
  const panel = document.createElement("details");
  panel.className = "glass";
  panel.innerHTML = `<summary>Reels</summary>
    <p>Add YouTube, Instagram or TikTok video links. New videos appear first.</p>
    <form class="reel-add">
      <label>Video link<input type="url" required placeholder="https://…" /></label>
      <button class="cta" type="submit">Add video</button>
    </form>
    <p class="reels-message" role="status"></p>
    <ul class="reels-admin-list"></ul>`;
  const addForm = panel.querySelector("form");
  const input = panel.querySelector("input");
  const add = panel.querySelector("button");
  const list = panel.querySelector("ul");
  const message = panel.querySelector(".reels-message");

  async function updateList() {
    const reels = await (await api("reels")).json();
    list.replaceChildren();
    if (!reels.length) {
      const item = document.createElement("li");
      item.textContent = "No videos added.";
      list.append(item);
    }
    for (const reel of reels) {
      const item = document.createElement("li");
      const link = document.createElement("a");
      link.href = reel.url;
      link.target = "_blank";
      link.rel = "noopener";
      link.textContent = reel.provider + " · " + reel.url;
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Remove";
      remove.setAttribute(
        "aria-label",
        "Remove " + reel.provider + " video " + reel.reelId,
      );
      remove.onclick = async () => {
        remove.disabled = true;
        try {
          await api("reels/" + reel.reelId, { method: "DELETE" });
          item.remove();
          message.textContent = "Video removed.";
          if (!list.children.length) await updateList();
        } catch (error) {
          message.textContent = error.message;
        } finally {
          remove.disabled = false;
        }
      };
      item.append(link, remove);
      list.append(item);
    }
  }
  addForm.onsubmit = async (event) => {
    event.preventDefault();
    add.disabled = true;
    try {
      await api("reels", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: input.value }),
      });
      input.value = "";
      await updateList();
      message.textContent = "Video saved.";
    } catch (error) {
      message.textContent = error.message;
    } finally {
      add.disabled = false;
      input.focus();
    }
  };
  panel.addEventListener("toggle", () => {
    if (panel.open)
      updateList().catch((error) => {
        message.textContent = error.message;
      });
  });
  return panel;
}
