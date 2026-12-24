// Browser half of the game. xbill.wasm calls the methods of XBillPage;
// user input goes back to it through the exported Module._web_* functions.
"use strict";

const SCORES_KEY = "xbill-scores";

const XBillPage = {
  canvas: document.getElementById("field"),
  sheet: null,       // the image holding every sprite
  frames: null,      // sprite path -> {x, y, w, h} within the sheet
  cursors: {},       // cache of generated cursor pictures
  cursor: null,      // the cursor picture in use
  mouse: null,       // mouse position on the canvas, null when outside
  menuItems: {},

  async loadSprites() {
    const response = await fetch("xbill-sheet.json");
    if (!response.ok) throw new Error("could not load xbill-sheet.json");
    this.frames = (await response.json()).frames;
    this.sheet = new Image();
    this.sheet.src = "xbill-sheet.png";
    await this.sheet.decode();
  },

  frame(path) {
    const f = this.frames[path];
    if (!f) throw new Error("missing sprite: " + path);
    return f;
  },

  picture(name) {
    return this.frame(`pixmaps/${name}.xpm`);
  },

  blit(ctx, f, x, y) {
    ctx.drawImage(this.sheet, f.x, f.y, f.w, f.h, x, y, f.w, f.h);
  },

  // Copy one sprite to its own canvas.
  spriteCanvas(f) {
    const c = document.createElement("canvas");
    c.width = f.w;
    c.height = f.h;
    this.blit(c.getContext("2d"), f, 0, 0);
    return c;
  },

  // Bitmaps are black on opaque white in the sheet. Paint the black pixels
  // with the given grey level (0-255) and make the white ones transparent.
  bitmapCanvas(f, level) {
    const c = this.spriteCanvas(f);
    const ctx = c.getContext("2d");
    const image = ctx.getImageData(0, 0, f.w, f.h);
    const d = image.data;
    for (let i = 0; i < d.length; i += 4) {
      const ink = d[i] < 128;
      d[i] = d[i + 1] = d[i + 2] = level;
      d[i + 3] = ink ? 255 : 0;
    }
    ctx.putImageData(image, 0, 0);
    return c;
  },

  // MARK: ---- window, menus and input ----

  makeWindow(size) {
    const canvas = this.canvas;
    canvas.width = canvas.height = size;
    this.screen = canvas.getContext("2d");

    // As in the original, draw off screen and copy finished frames over.
    this.back = document.createElement("canvas");
    this.back.width = this.back.height = size;
    this.ctx = this.back.getContext("2d");
    this.ctx.lineWidth = 2;
    this.ctx.lineCap = "round";
    this.ctx.font = "13px sans-serif";

    const send = (fn, e) => {
      const r = canvas.getBoundingClientRect();
      fn(Math.floor((e.clientX - r.left) * size / r.width),
         Math.floor((e.clientY - r.top) * size / r.height));
    };
    // Runs before the game's own handlers, so the cursor is never out of place.
    const track = e => {
      const r = canvas.getBoundingClientRect();
      this.mouse = e.pointerType !== "mouse" || e.type === "pointerleave"
        ? null
        : { x: Math.floor((e.clientX - r.left) * size / r.width),
            y: Math.floor((e.clientY - r.top) * size / r.height) };
      if (this.cursor) this.refresh();
    };
    for (const type of ["pointerenter", "pointermove", "pointerdown", "pointerleave"])
      canvas.addEventListener(type, track);

    canvas.addEventListener("pointerdown", e => {
      if (e.button !== 0 || !e.isPrimary) return;
      canvas.setPointerCapture(e.pointerId); // see the release even if outside
      send(Module._web_button_press, e);
    });
    canvas.addEventListener("pointerup", e => {
      if (e.button === 0 && e.isPrimary) send(Module._web_button_release, e);
    });
    canvas.addEventListener("pointercancel", e => {
      if (e.isPrimary) send(Module._web_button_release, e);
    });

    // The original pauses while the mouse is outside the window. Fingers
    // "leave" on every tap, so this only applies to a mouse.
    canvas.addEventListener("pointerenter", e => {
      if (e.pointerType === "mouse") Module._web_enter_window();
    });
    canvas.addEventListener("pointerleave", e => {
      if (e.pointerType === "mouse") Module._web_leave_window();
    });
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) Module._web_leave_window();
      else Module._web_enter_window();
    });

    // Close an open menu when clicking elsewhere.
    document.addEventListener("pointerdown", e => {
      for (const menu of document.querySelectorAll("#menubar details"))
        if (!menu.contains(e.target)) menu.open = false;
    });
  },

  addMenuItem(menu, dialog, label) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.addEventListener("click", () => {
      button.closest("details").open = false;
      Module._web_menu(dialog);
    });
    document.querySelector(`#menubar [data-menu="${menu}"]`).append(button);
    this.menuItems[dialog] = button;
  },

  setMenuEnabled(dialog, enabled) {
    this.menuItems[dialog].disabled = !enabled;
  },

  // MARK: ---- drawing ----

  clear() {
    this.ctx.fillStyle = "white";
    this.ctx.fillRect(0, 0, this.back.width, this.back.height);
    this.ctx.fillStyle = "black";
  },

  refresh() {
    this.screen.drawImage(this.back, 0, 0);
    if (this.cursor && this.mouse) {
      const { cursor, mouse } = this;
      this.screen.drawImage(cursor, mouse.x - (cursor.width >> 1),
                            mouse.y - (cursor.height >> 1));
    }
  },

  drawImage(name, x, y) {
    this.blit(this.ctx, this.picture(name), x, y);
  },

  drawLine(x1, y1, x2, y2) {
    this.ctx.beginPath();
    this.ctx.moveTo(x1, y1);
    this.ctx.lineTo(x2, y2);
    this.ctx.stroke();
  },

  drawString(str, x, y) {
    this.ctx.fillText(str, x, y);
  },

  // X cursors are a black bitmap over an optional white mask. They are drawn on
  // the canvas because Chrome drops CSS cursor images on click in an iframe.
  setCursor(name, masked) {
    if (!this.cursors[name]) {
      const f = this.frame(`bitmaps/${name}.xbm`);
      const c = document.createElement("canvas");
      c.width = f.w;
      c.height = f.h;
      const ctx = c.getContext("2d");
      if (masked) {
        const mask = this.frame(`bitmaps/${name}_mask.xbm`);
        ctx.drawImage(this.bitmapCanvas(mask, 255), 0, 0);
      }
      ctx.drawImage(this.bitmapCanvas(f, 0), 0, 0);
      this.cursors[name] = c;
    }
    this.cursor = this.cursors[name];
    this.canvas.style.cursor = "none";
    this.refresh();
  },

  // MARK: ---- dialogs ----

  // Resolves to {ok, value} once the user has answered.
  dialog({ text, pictures, button, cancel, input }) {
    return new Promise(resolve => {
      const dlg = document.createElement("dialog");
      const form = document.createElement("form");
      form.method = "dialog"; // submitting closes the dialog

      for (const name of pictures)
        form.append(this.spriteCanvas(this.picture(name)));

      const pre = document.createElement("pre");
      pre.textContent = text;
      form.append(pre);

      let field = null;
      if (input) {
        field = document.createElement("input");
        field.maxLength = 20;
        field.autocomplete = "off";
        field.setAttribute("aria-label", text);
        form.append(field);
      }

      const buttons = document.createElement("div");
      buttons.className = "buttons";
      const addButton = (label, value) => {
        const b = document.createElement("button");
        b.value = value;
        b.textContent = label;
        buttons.append(b);
      };
      addButton(button, "ok");
      if (cancel) addButton("Cancel", "cancel");
      form.append(buttons);

      dlg.append(form);
      // Escape closes the dialog too, leaving returnValue empty.
      dlg.addEventListener("close", () => {
        dlg.remove();
        resolve({
          ok: dlg.returnValue === "ok",
          value: field ? field.value.trim() : ""
        });
      });
      document.body.append(dlg);
      dlg.showModal();
      if (field) field.focus();
    });
  },

  // MARK: ---- scores ----

  // Storage can be unavailable (private browsing); the game works without it.
  saveScores(text) {
    try { localStorage.setItem(SCORES_KEY, text); } catch (e) { console.warn(e); }
  },

  savedScores() {
    try { return localStorage.getItem(SCORES_KEY); } catch (e) { return null; }
  },

  quit() {
    location.reload(); // back to the title screen
  }
};

// Emscripten attaches the compiled program to this global.
var Module = {};

// The C main() draws the logo straight away, so sprites have to come first.
XBillPage.loadSprites().then(() => {
  const script = document.createElement("script");
  script.src = "xbill.js";
  document.body.append(script);
}).catch(err => {
  console.error(err);
  document.getElementById("error").textContent =
    "XBill could not start: " + err.message;
});
