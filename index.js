const DIFFICULTIES = {
    easy: { columns: 10, rows: 10, mines: 10 },
    medium: { columns: 16, rows: 16, mines: 40 },
    hard: { columns: 24, rows: 24, mines: 99 },
};

function saveSettings() {
    try {
        localStorage.setItem("settings", JSON.stringify(settings));
    } catch (e) {
        // storage may be unavailable (private browsing, etc.)
    }
}

function syncDifficultySelection() {
    document.querySelectorAll(".difficulty").forEach((radio) => {
        const preset = DIFFICULTIES[radio.value];
        radio.checked = !!preset &&
            preset.columns === settings.columns &&
            preset.rows === settings.rows &&
            preset.mines === settings.mines;
    });
}

// get the settings from local storage, if unset provide default values
let settings = JSON.parse(localStorage.getItem("settings"))||{ columns: 10, rows: 10, mines: 10 };
let longerSide;
let baseFontSize;
let fontSize;
let boxSize;
let gridItemList;
// make different difficulty levels with different amounts of mines
let mineCount;
let flagCount;
let gameBoard = document.getElementById("board");
const minesRangeSelector = document.getElementById("mines-selector");
let used;
let turnCount;
let availableForMine;

let leftButtonDown = false;
let rightButtonDown = false;
let lastTouchTime = 0;
let flagMode = false;

function createMines(mineCount) {
    const target = Math.min(mineCount, availableForMine.length);
    for (let i = 0; i < target; i++) {
        let cell = Math.floor(Math.random() * availableForMine.length);
        const location = availableForMine[cell];
        gridItemList[location].classList.add("mine");
        availableForMine = availableForMine.filter((mine) => mine !== location);
    }
}

function gridItemCreate(boxCount) {
    for (let i = 0; i < boxCount; i++) {
        let gridItem = document.createElement("div");
        gridItem.className = "grid-item";
        gridItem.style.fontSize = `${fontSize}px`;
        gameBoard.appendChild(gridItem);
        gridItemList.push(gridItem);
        gridItem.addEventListener("mousedown", click);
        gridItem.dataset.cellLocation = i;
    }
}

function click(e) {
    if (Date.now() - lastTouchTime < 700) return;
    setTimeout(() => {
        if (leftButtonDown && rightButtonDown) {
            bothClick(e);
        } else if (leftButtonDown) {
            leftClick(e);
        } else if (rightButtonDown) {
            rightClick(e);
        }
        document.getElementById("mineCounter").innerText = `Mines: ${
            mineCount - flagCount
        }`;
    }, 20);
}

function leftClick(e)   {
    if (e.target.classList.contains("flag")) {
        return;
    }
    if (gameBoard.classList.contains("you-won")) {
        return;
    }
    if (gameBoard.classList.contains("game-over")) {
        return;
    }
    turnCount++; // adds turnCount
    let cellLocation = parseInt(e.target.dataset.cellLocation);

    // only creates mines after left click has occurred so location is known to avoid mines
    if (turnCount === 1) {
        let notAvailableForMine = [cellLocation , ...getAdjacentCells(cellLocation).map((cell)=>{
            return parseInt(cell.dataset.cellLocation)})];
        availableForMine = [...Array(gridItemList.length).keys()].filter((num)=>{
            return !notAvailableForMine.includes(num);
        });
        createMines(mineCount);
    }

    let numOfMines = getAdjacentClass(cellLocation, "mine");

    if (e.target.classList.contains("mine")) {
        gameBoard.classList.add("game-over");
    } else {
        if (numOfMines !== 0) {
            e.target.classList.add("clicked");
            e.target.classList.remove("flag");
            e.target.dataset.mineCount = numOfMines;
        } else {
            getBlankCells(cellLocation);
        }
    }
    for (let i = 0; i < gridItemList.length; i++) {
        if (
            gridItemList[i].className === "grid-item" ||
            gridItemList[i].className === "grid-item flag"
        ) {
            return;
        }
    }
    gameBoard.classList.add("you-won");
    document.getElementById("mineCounter").innerText = "Mines: 0";
}

function rightClick(e) {
    if (e.target.classList.contains("clicked")) {
        return;
    }
    if (e.target.classList.contains("empty-cell")) {
        return;
    }
    if (gameBoard.classList.contains("you-won")) {
        return;
    }
    if (gameBoard.classList.contains("game-over")) {
        return;
    }
    e.target.classList.toggle("flag");
    if (e.target.classList.contains("flag")) {
        flagCount++;
    } else {
        flagCount--;
    }
    document.getElementById("mineCounter").innerText = `Mines: ${
        mineCount - flagCount
    }`;
}

function bothClick(e) {
    let cellLocation = parseInt(e.target.dataset.cellLocation);
    let numOfAdjacentFlags = getAdjacentClass(cellLocation, "flag");
    let numOfMines = getAdjacentClass(cellLocation, "mine");

    if (
        e.target.classList.contains("clicked") &&
        numOfAdjacentFlags === numOfMines
    ) {
        turnCount++;
        let adjacentCells = getAdjacentCells(cellLocation);
        adjacentCells.forEach((cell) => leftClick({ target: cell }));
    }
}

function getBlankCells(cellLocation) {
    if (used.includes(cellLocation)) {
        return;
    }

    used.push(cellLocation);

    let numOfMines = getAdjacentClass(cellLocation, "mine");
    if (gridItemList[cellLocation].classList.contains("flag")){
        gridItemList[cellLocation].classList.remove("flag");
        flagCount--;
    }
    if (numOfMines !== 0) {
        gridItemList[cellLocation].dataset.mineCount = numOfMines;
        gridItemList[cellLocation].classList.add("clicked");
        return;
    }

    gridItemList[cellLocation].classList.add("empty-cell");

    let adjacentCells = getAdjacentCells(cellLocation);

    adjacentCells.forEach((cell) => {
        getBlankCells(parseInt(cell.dataset.cellLocation));
    });
}

function getAdjacentCells(cellLocation) {
    let checkLocations = [];
    const columnIndex = cellLocation % settings.columns;

    if (columnIndex !== 0) {
        // left
        checkLocations.push(gridItemList[cellLocation - 1]);
    }
    if (columnIndex !== settings.columns - 1) {
        // right
        checkLocations.push(gridItemList[cellLocation + 1]);
    }
    if (cellLocation - settings.columns >= 0) {
        // up
        checkLocations.push(gridItemList[cellLocation - settings.columns]);
    }
    if (cellLocation + settings.columns < gridItemList.length) {
        // down
        checkLocations.push(gridItemList[cellLocation + settings.columns]);
    }
    if (columnIndex !== 0 && cellLocation - settings.columns - 1 >= 0) {
        // up left
        checkLocations.push(gridItemList[cellLocation - settings.columns - 1]);
    }
    if (
        columnIndex !== settings.columns - 1 &&
        cellLocation + settings.columns + 1 < gridItemList.length
    ) {
        // down right
        checkLocations.push(gridItemList[cellLocation + settings.columns + 1]);
    }
    if (
        columnIndex !== settings.columns - 1 &&
        cellLocation - settings.columns >= 0
    ) {
        // up right
        checkLocations.push(gridItemList[cellLocation - settings.columns + 1]);
    }
    if (
        columnIndex !== 0 &&
        cellLocation + settings.columns < gridItemList.length
    ) {
        // down left
        checkLocations.push(gridItemList[cellLocation + settings.columns - 1]);
    }

    return checkLocations;
}

function getAdjacentClass(cellLocation, className) {
    let adjacentCells = getAdjacentCells(cellLocation);

    let numOfAdjacentCells = 0;
    adjacentCells.forEach((cell) => {
        if (cell.classList.contains(className)) {
        numOfAdjacentCells++;
        }
    });

    return numOfAdjacentCells;
}

function isStackedLayout() {
    return window.matchMedia("(max-width: 800px)").matches;
}

function resizeBoard() {
    const playArea = document.getElementById("play-area");
    const heading = playArea.querySelector("h1");
    const container = document.querySelector(".container");
    const stacked = isStackedLayout();
    const hostWidth = playArea.clientWidth > 0 ? playArea.clientWidth : container.clientWidth;
    const availableWidth = (hostWidth || document.documentElement.clientWidth) - 16;
    const viewportHeight = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    // mobile reserves space for topbar/restart/mode button; desktop uses heading only
    const reserved = stacked ? 230 : heading.offsetHeight - 40;
    const availableHeight = viewportHeight - reserved;
    const baseBoxSize = 700 / longerSide;
    boxSize = Math.max(8, Math.floor(Math.min(
        baseBoxSize,
        availableWidth / settings.columns,
        availableHeight > 0 ? availableHeight / settings.rows : baseBoxSize
    )));
    fontSize = Math.max(7, Math.min(47, Math.round(baseFontSize * (boxSize / baseBoxSize))));
    gameBoard.style.gridTemplateColumns = `repeat(${settings.columns}, ${boxSize}px)`;
    gameBoard.style.gridTemplateRows = `repeat(${settings.rows}, ${boxSize}px)`;
    if (gridItemList) {
        gridItemList.forEach((item) => {
            item.style.fontSize = `${fontSize}px`;
        });
    }
}

function reset() {
      // sets all values to default settings
      turnCount = 0;

    if (settings.columns >= settings.rows) {
        longerSide = settings.columns;
    } else if (settings.rows > settings.columns) {
        longerSide = settings.rows;
    }

    switch (longerSide) {
    case 10:
      fontSize = 47;
      break;
    case 11:
      fontSize = 41;
      break;
    case 12:
      fontSize = 36;
      break;
    case 13:
      fontSize = 32;
      break;
    case 14:
      fontSize = 30;
      break;
    case 15:
      fontSize = 28;
      break;
    case 16:
      fontSize = 26;
      break;
    case 17:
      fontSize = 24;
      break;
    case 18:
      fontSize = 22;
      break;
    case 19:
      fontSize = 20;
      break;
    case 20:
      fontSize = 19;
      break;
    case 21:
      fontSize = 18;
      break;
    case 22:
      fontSize = 17;
      break;
    case 23:
      fontSize = 16;
      break;
    case 24:
      fontSize = 15;
      break;
    case 25:
      fontSize = 14;
      break;
    case 26:
      fontSize = 13;
      break;
    case 27:
      fontSize = 12;
      break;
    case 28:
      fontSize = 12;
      break;
    case 29:
      fontSize = 12;
      break;
    case 30:
      fontSize = 11;
      break;
  }
  baseFontSize = fontSize;

    gridItemList = [];
    availableForMine = [];

    // make different difficulty levels with different amounts of mines
    const cellCount = settings.columns * settings.rows;
    const maxMines = Math.min(Math.floor(cellCount * 0.9), Math.max(1, cellCount - 9));
    const minMines = Math.min(Math.max(1, Math.floor(longerSide / 2)), maxMines);
    settings.mines = Math.min(maxMines, Math.max(minMines, settings.mines));
    mineCount = Math.floor(settings.mines);
    // mineCount = Math.floor(3);
    flagCount = 0;

    used = [];

    gameBoard.innerHTML = "";
    gameBoard.className = "grid-container";
    resizeBoard();
    document.getElementById("rows-selector-value").innerText = settings.rows;
    document.getElementById("mines-selector-value").innerText = settings.mines;
    document.getElementById("cols-selector-value").innerText = settings.columns;
    document.getElementById("cols-selector").value=settings.columns;
    document.getElementById("rows-selector").value=settings.rows;

    minesRangeSelector.max = maxMines;
    minesRangeSelector.min = minMines;
    minesRangeSelector.value = settings.mines;

    gridItemCreate(settings.columns * settings.rows);
    document.getElementById("mineCounter").innerText = `Mines: ${mineCount}`;
    syncDifficultySelection();
}

function updateCols(e) {
    settings.columns = parseInt(e.target.value);
    if (
        settings.mines >
        Math.floor(settings.columns * settings.rows * .9)
    ) {
        settings.mines = Math.floor(
            settings.columns * settings.rows * .9
        );
    }
    saveSettings();
    reset();
}

function updateRows(e) {
    settings.rows = parseInt(e.target.value);
    if (
        settings.mines >
        Math.floor(settings.columns * settings.rows * .9)
    ) {
        settings.mines = Math.floor(
            settings.columns * settings.rows * .9
        );
    }
    saveSettings();
    reset();
}

function updateMines(e) {
    settings.mines = parseInt(e.target.value);
    saveSettings();
    reset();
}


// event listeners
document.addEventListener("mousedown", (e) => {
  // ignore mouse events synthesized from touch input
  if (Date.now() - lastTouchTime < 700) return;
  // left click
  if (e.button === 0) {
    leftButtonDown = true;
  }
  // right button
  if (e.button === 2) {
    rightButtonDown = true;
  }
});

document.addEventListener("mouseup", (e) => {
  // left click
  if (e.button === 0) {
    leftButtonDown = false;
  }
  // right button
  if (e.button === 2) {
    rightButtonDown = false;
  }
});

document
    .getElementById("play-area")
    .addEventListener("contextmenu", (e) => e.preventDefault());
document.getElementById("restartButton").addEventListener("click", reset);
const restartButtonMobile = document.getElementById("restartButtonMobile");
if (restartButtonMobile) restartButtonMobile.addEventListener("click", reset);
document.getElementById("cols-selector").addEventListener("input", updateCols);
document.getElementById("rows-selector").addEventListener("input", updateRows);
document
    .getElementById("mines-selector")
    .addEventListener("input", updateMines);

const settingsPanel = document.getElementById("settingsPanel");
const settingsBackdrop = document.getElementById("settingsBackdrop");
const settingsToggle = document.getElementById("settingsToggle");
const closeSettingsButton = document.getElementById("closeSettingsButton");
const flagModeButton = document.getElementById("flagModeButton");

function setFlagMode(enabled) {
    flagMode = enabled;
    if (flagModeButton) {
        flagModeButton.setAttribute("aria-pressed", String(flagMode));
        flagModeButton.textContent = flagMode ? "🚩 Flag" : "⛏ Dig";
    }
}

function setSettingsOpen(open) {
    if (!settingsPanel || !settingsBackdrop || !settingsToggle) return;
    settingsPanel.classList.toggle("open", open);
    settingsBackdrop.classList.toggle("open", open);
    settingsToggle.setAttribute("aria-expanded", String(open));
}

if (flagModeButton) {
    flagModeButton.addEventListener("click", () => setFlagMode(!flagMode));
}
if (settingsToggle) {
    settingsToggle.addEventListener("click", () => {
        setSettingsOpen(!settingsPanel.classList.contains("open"));
    });
}
if (closeSettingsButton) {
    closeSettingsButton.addEventListener("click", () => setSettingsOpen(false));
}
if (settingsBackdrop) {
    settingsBackdrop.addEventListener("click", () => setSettingsOpen(false));
}
setFlagMode(false);

document.querySelectorAll(".difficulty").forEach((radio) => {
    radio.addEventListener("change", (e) => {
        const preset = DIFFICULTIES[e.target.value];
        if (!preset) return;
        settings = { ...preset };
        saveSettings();
        reset();
    });
});

// save all settings before closing window
window.onbeforeunload = function(){
   saveSettings();
}

// touch input: tap to reveal (or chord on a revealed number), hold to flag
const LONG_PRESS_MS = 450;
const MOVE_TOLERANCE = 12;
let touchState = null;

function clearTouch() {
    if (!touchState) return;
    clearTimeout(touchState.timer);
    touchState.cell.classList.remove("pressing");
    touchState = null;
}

gameBoard.addEventListener("touchstart", (e) => {
    if (e.touches.length !== 1) {
        clearTouch();
        return;
    }
    const cell = e.target.closest(".grid-item");
    if (!cell) return;
    // touch-action: pan-y allows vertical scrolling; suppress emulated mouse events below
    lastTouchTime = Date.now();
    clearTouch();
    const touch = e.touches[0];
    touchState = {
        cell,
        x: touch.clientX,
        y: touch.clientY,
        moved: false,
        longPressed: false,
        timer: null,
    };
    cell.classList.add("pressing");
    const state = touchState;
    state.timer = setTimeout(() => {
        if (touchState !== state) return;
        state.longPressed = true;
        state.cell.classList.remove("pressing");
        if (navigator.vibrate) navigator.vibrate(15);
        rightClick({ target: state.cell });
        document.getElementById("mineCounter").innerText = `Mines: ${mineCount - flagCount}`;
    }, LONG_PRESS_MS);
}, { passive: false });

gameBoard.addEventListener("touchmove", (e) => {
    if (!touchState) return;
    const touch = e.touches[0];
    if (Math.hypot(touch.clientX - touchState.x, touch.clientY - touchState.y) > MOVE_TOLERANCE) {
        touchState.moved = true;
        clearTouch();
    }
}, { passive: true });

gameBoard.addEventListener("touchend", () => {
    if (!touchState) return;
    const state = touchState;
    clearTouch();
    if (state.moved || state.longPressed) return;
    if (flagMode) {
        rightClick({ target: state.cell });
    } else if (state.cell.classList.contains("clicked")) {
        bothClick({ target: state.cell });
    } else {
        leftClick({ target: state.cell });
    }
    document.getElementById("mineCounter").innerText = `Mines: ${mineCount - flagCount}`;
});

gameBoard.addEventListener("touchcancel", clearTouch);

let resizeFrame = null;
function scheduleResize() {
    if (resizeFrame) cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
        resizeFrame = null;
        resizeBoard();
    });
}
window.addEventListener("resize", scheduleResize);
window.addEventListener("orientationchange", scheduleResize);
window.addEventListener("blur", () => {
    leftButtonDown = false;
    rightButtonDown = false;
});
// enable :active CSS feedback on iOS Safari
document.addEventListener("touchstart", () => {}, { passive: true });
if (typeof ResizeObserver !== "undefined") {
    let lastWidth = 0;
    new ResizeObserver((entries) => {
        const width = entries[0].contentRect.width;
        if (Math.abs(width - lastWidth) > 1) {
            lastWidth = width;
            scheduleResize();
        }
    }).observe(document.querySelector(".container"));
}

// game setup
reset();
