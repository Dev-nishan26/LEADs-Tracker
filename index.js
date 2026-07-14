let links = []; // each item: { id, name, url }

const savetb = document.getElementById("button2");
const inputel = document.getElementById("inputbt");
const buttonel = document.getElementById("button");
const ulel = document.getElementById("ul");
const buttondl = document.getElementById("buttondl");
const selectAllEl = document.getElementById("selectAll");
const bottomRow = document.getElementById("bottomRow");
const emptyMsg = document.getElementById("emptyMsg");

// ---- load + migrate old data ----
const fromstrg = JSON.parse(localStorage.getItem("hi"));
if (Array.isArray(fromstrg) && fromstrg.length > 0) {
    if (typeof fromstrg[0] === "string") {
        // old format was just an array of url strings -> migrate
        links = fromstrg.map((u) => ({ id: makeId(), name: u, url: u }));
        save();
    } else {
        links = fromstrg;
    }
}
render();

function makeId() {
    return Date.now() + "-" + Math.random().toString(36).slice(2, 8);
}

function save() {
    localStorage.setItem("hi", JSON.stringify(links));
}

function shortenName(name, max = 40) {
    if (!name) return "";
    return name.length > max ? name.slice(0, max - 1) + "…" : name;
}

// ---- Save Tab button: uses the tab's title as the display name ----
savetb.addEventListener("click", function () {
    chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
        const tab = tabs[0];
        const name = shortenName(tab.title || tab.url);
        links.push({ id: makeId(), name: name, url: tab.url });
        save();
        render();
    });
});

// ---- Save Input button: manual link, name = hostname if it parses as a URL ----
buttonel.addEventListener("click", function () {
    const value = inputel.value.trim();
    if (!value) return;

    let name = value;
    try {
        name = new URL(value).hostname.replace("www.", "");
    } catch (e) {
        // not a valid absolute URL, just use the raw text as the name
    }

    links.push({ id: makeId(), name: shortenName(name), url: value });
    save();
    render();
    inputel.value = "";
});

// ---- render list ----
function render() {
    ulel.innerHTML = "";

    if (links.length === 0) {
        bottomRow.style.display = "none";
        emptyMsg.style.display = "block";
        return;
    }

    emptyMsg.style.display = "none";
    bottomRow.style.display = "flex";
    selectAllEl.checked = false;

    for (let i = 0; i < links.length; i++) {
        const item = links[i];
        const li = document.createElement("li");
        li.innerHTML = `
            <input type="checkbox" class="rowCheck" data-id="${item.id}">
            <div class="link-info">
                <a target="_blank" href="${item.url}">${item.name}</a>
                <small>${item.url}</small>
            </div>
        `;
        ulel.appendChild(li);
    }

    updateDeleteButtonState();
}

// enable/disable delete button based on selection
function updateDeleteButtonState() {
    const anyChecked = document.querySelectorAll(".rowCheck:checked").length > 0;
    buttondl.disabled = !anyChecked;
}
updateDeleteButtonState();

ulel.addEventListener("change", function (e) {
    if (e.target.classList.contains("rowCheck")) {
        updateDeleteButtonState();
    }
});

selectAllEl.addEventListener("change", function () {
    const checked = selectAllEl.checked;
    document.querySelectorAll(".rowCheck").forEach((cb) => (cb.checked = checked));
    updateDeleteButtonState();
});

// ---- delete only the selected items ----
buttondl.addEventListener("click", function () {
    const selectedIds = Array.from(document.querySelectorAll(".rowCheck:checked")).map(
        (cb) => cb.dataset.id
    );
    if (selectedIds.length === 0) return;

    links = links.filter((item) => !selectedIds.includes(item.id));
    save();
    render();
});
