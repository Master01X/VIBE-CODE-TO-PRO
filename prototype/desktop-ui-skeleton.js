(() => {
  const shell = document.getElementById("lesson-shell");
  const toolTabs = Array.from(document.querySelectorAll("[data-tool]"));
  const toolPanels = Array.from(document.querySelectorAll("[data-tool-panel]"));
  const announcement = document.getElementById("tool-announcement");
  const activeFile = document.querySelector("[data-active-file]");
  const backdrop = document.querySelector("[data-close-panels]");
  const narrowScreen = window.matchMedia("(max-width: 1180px)");
  const panes = ["brief", "tutor"];
  const fileNames = {
    pipeline: "pipeline.md",
    prd: "prd.md",
    stories: "user-stories.md",
    mvp: "mvp.md",
    data: "data-model.md",
    stack: "architecture.md",
    wireframe: "wireframes.md",
    interview: "interview.md"
  };

  function isPaneOpen(pane) {
    return narrowScreen.matches
      ? shell.classList.contains(`is-${pane}-open`)
      : !shell.classList.contains(`is-${pane}-collapsed`);
  }

  function updatePaneControls() {
    panes.forEach((pane) => {
      const expanded = isPaneOpen(pane);
      document.getElementById(`${pane}-panel`).setAttribute("aria-hidden", String(!expanded));
      document.querySelectorAll(`[data-pane-toggle="${pane}"]`).forEach((button) => {
        button.setAttribute("aria-expanded", String(expanded));
      });
    });

    const overlayOpen = narrowScreen.matches && panes.some((pane) => isPaneOpen(pane));
    shell.classList.toggle("is-overlay-open", overlayOpen);
    backdrop.hidden = !overlayOpen;
  }

  function setPaneOpen(pane, open) {
    if (narrowScreen.matches) {
      panes.forEach((otherPane) => {
        shell.classList.toggle(`is-${otherPane}-open`, otherPane === pane && open);
      });
    } else {
      shell.classList.toggle(`is-${pane}-collapsed`, !open);
    }

    updatePaneControls();
  }

  function focusPaneToggle(pane) {
    const toggle = document.querySelector(`[data-pane-toggle="${pane}"]`);
    if (toggle) toggle.focus();
  }

  document.querySelectorAll("[data-pane-toggle]").forEach((button) => {
    button.addEventListener("click", () => {
      const pane = button.dataset.paneToggle;
      const opening = !isPaneOpen(pane);
      setPaneOpen(pane, opening);
      if (opening && narrowScreen.matches) {
        const closeButton = document.querySelector(`[data-pane-close="${pane}"]`);
        if (closeButton) closeButton.focus();
      }
    });
  });

  document.querySelectorAll("[data-pane-close]").forEach((button) => {
    button.addEventListener("click", () => {
      const pane = button.dataset.paneClose;
      setPaneOpen(pane, false);
      focusPaneToggle(pane);
    });
  });

  backdrop.addEventListener("click", () => {
    panes.forEach((pane) => {
      if (isPaneOpen(pane)) {
        setPaneOpen(pane, false);
        focusPaneToggle(pane);
      }
    });
  });

  function activateTool(tool, moveFocus) {
    const selectedTab = toolTabs.find((tab) => tab.dataset.tool === tool);
    const selectedPanel = toolPanels.find((panel) => panel.dataset.toolPanel === tool);
    if (!selectedTab || !selectedPanel) {
      throw new Error(`Missing workspace tool panel: ${tool}`);
    }

    toolTabs.forEach((tab) => {
      const selected = tab === selectedTab;
      tab.classList.toggle("active", selected);
      tab.setAttribute("aria-selected", String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    toolPanels.forEach((panel) => {
      panel.hidden = panel !== selectedPanel;
    });

    activeFile.textContent = fileNames[tool];
    announcement.textContent = `${selectedPanel.dataset.toolTitle} selected.`;
    if (moveFocus) selectedTab.focus();
  }

  toolTabs.forEach((tab) => {
    tab.addEventListener("click", () => activateTool(tab.dataset.tool, false));
    tab.addEventListener("keydown", (event) => {
      const currentIndex = toolTabs.indexOf(tab);
      let nextIndex = currentIndex;

      if (event.key === "ArrowRight") nextIndex = (currentIndex + 1) % toolTabs.length;
      else if (event.key === "ArrowLeft") nextIndex = (currentIndex - 1 + toolTabs.length) % toolTabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = toolTabs.length - 1;
      else return;

      event.preventDefault();
      activateTool(toolTabs[nextIndex].dataset.tool, true);
    });
  });

  function isTextEntry(target) {
    return target instanceof Element &&
      (target.isContentEditable || Boolean(target.closest("input, textarea, select, [contenteditable='true']")));
  }

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && narrowScreen.matches) {
      panes.forEach((pane) => {
        if (isPaneOpen(pane)) {
          setPaneOpen(pane, false);
          focusPaneToggle(pane);
        }
      });
      return;
    }

    if (!event.ctrlKey || event.altKey || event.metaKey || isTextEntry(event.target)) return;
    const key = event.key.toLowerCase();
    if (key !== "b" && key !== "j") return;

    event.preventDefault();
    const pane = key === "b" ? "brief" : "tutor";
    setPaneOpen(pane, !isPaneOpen(pane));
  });

  function resetForViewport() {
    shell.classList.remove("is-brief-open", "is-tutor-open", "is-overlay-open");
    shell.classList.remove("is-brief-collapsed", "is-tutor-collapsed");
    updatePaneControls();
  }

  if (narrowScreen.addEventListener) narrowScreen.addEventListener("change", resetForViewport);
  else narrowScreen.addListener(resetForViewport);

  updatePaneControls();
})();
