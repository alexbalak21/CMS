# MiniCMS (MVP)

A lightweight, purely frontend Content Management System (CMS) prototype designed for non-technical users to build reusable web components and assemble responsive webpages without writing code.

Built with **HTML5**, **CSS3**, **Vanilla JavaScript**, and **Bootstrap 5.3** (via CDN), using browser `localStorage` for seamless persistence between views—no backend or database required.

---

## ✨ Features

### 1. Block Builder (`block-builder.html`)
Create, customize, and save reusable content sections to a local library:
* **Live Responsive Preview:** Real-time rendering with instant viewport toggles for **Desktop**, **Tablet (768px)**, and **Mobile (375px)**.
* **Visual Drag-and-Drop Mode:** Drag Bootstrap 5 elements (*2-Column Container, Heading, Paragraph, Image, Button, Card*) onto the canvas and edit text, image URLs, links, alignment, background colors, and padding via an interactive inspector.
* **Code Mode:** Direct HTML5 and Custom CSS editors with two-way synchronization between the visual canvas and live preview.
* **Block Library & Starters:** Includes 3 prebuilt starter blocks (*Hero Banner*, *3-Column Feature Cards*, *Call-to-Action Section*) and full CRUD support (Save, Load, Edit, Delete) in `localStorage`.

### 2. Page Builder (`page-builder.html`)
Assemble full webpages from your saved blocks and export them for hosting:
* **Page Stack Management:** Click to add blocks from your library, reorder them via drag-and-drop (powered by SortableJS) or Up/Down arrows, and remove unwanted sections.
* **Instance-Level Content Editing:** Edit text and image URLs on individual page blocks without overwriting the master template in your library.
* **Live Full-Page Preview:** Real-time rendering combining all assembled blocks and custom CSS.
* **One-Click HTML Export:** Compiles the page structure and custom styles into a clean, standalone `.html` file ready for deployment.

---

## 📁 Project Structure

```text
cms/
├── block-builder.html   # Block creation & customization workspace
├── page-builder.html    # Full-page assembly & HTML export workspace
├── styles.css           # Admin UI layout & split-screen styling
├── app.js               # State management (localStorage), drag-and-drop & export logic
└── README.md            # Project documentation
```

---

## 🚀 Getting Started

Because this MVP runs entirely in the browser with CDN dependencies, no build tools or package installations are required.

1. **Clone the repository:**
   ```bash
   git clone https://github.com<your-username>/<your-repo-name>.git
   cd <your-repo-name>
   ```
2. **Switch to the MVP branch (if applicable):**
   ```bash
   git checkout mvp
   ```
3. **Run the app:**
   * Double-click `block-builder.html` to open it directly in your browser, **or**
   * Open the folder in VS Code and launch `block-builder.html` using the **Live Server** extension.

---

## 🛠️ Tech Stack

* **HTML5 & CSS3**
* **Vanilla JavaScript (ES6+)**
* **Bootstrap 5.3 & Bootstrap Icons** (via jsDelivr CDN)
* **SortableJS** (via jsDelivr CDN)
* **Web Storage API (`localStorage`)**

---

## 🗺️ Roadmap (Future Phases)

* [ ] Connect `Store` data layer (`app.js`) to a REST API / backend database
* [ ] Multi-page creation and switching
* [ ] Local image upload support (Base64 or cloud storage integration)
* [ ] Automatic CSS scoping per block to prevent class collisions

---

## 📄 License

This project is open-source and available under the [MIT License](LICENSE).
