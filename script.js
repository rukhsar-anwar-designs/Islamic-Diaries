import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getFirestore, collection, getDocs, addDoc, deleteDoc, doc, updateDoc } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
// Auto Direction - Urdu Right, English Left
function setDirectionByValue(input) {
  if (!input.value) {
    input.style.direction = 'rtl';
    input.style.textAlign = 'right';
    return;
  }
  let firstChar = input.value.charAt(0);
  let isUrdu = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF]/.test(firstChar);
  if (isUrdu) {
    input.style.direction = 'rtl';
    input.style.textAlign = 'right';
  } else {
    input.style.direction = 'ltr';
    input.style.textAlign = 'left';
  }
}
function autoDirection(input) {
  setDirectionByValue(input);
  input.addEventListener('input', function() {
    setDirectionByValue(this);
  });
}
autoDirection(document.getElementById('titleInput'));
autoDirection(document.getElementById('contentInput'));

setInterval(() => {
  document.querySelectorAll('input, textarea').forEach((el) => {
    if (!el.dataset.done) {
      el.dataset.done = "yes";
      autoDirection(el);
    }
  });
}, 500);
autoDirection(document.getElementById('titleInput'));
autoDirection(document.getElementById('contentInput'));
setTimeout(() => {
  editContent.focus();
  let len = editContent.value.length;
  editContent.setSelectionRange(len, len);
}, 100);
const firebaseConfig = {
  apiKey: "TUMHARI_API_KEY_YAHAN",
  authDomain: "notes-by-rukhsar.firebaseapp.com",
  projectId: "notes-by-rukhsar",
  storageBucket: "notes-by-rukhsar.firebasestorage.app",
  messagingSenderId: "416916175889",
  appId: "1:416916175889:web:0d823da4d943e9e9fa05b0"
};
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const querySnapshot = await getDocs(collection(db, "notes"));
let html = "";
let trashHtml = "";
let notesList = [];
let trashList = [];
const now = Date.now();
const THIRTY_DAYS = 30 * 24 * 60 * 60 * 1000;
querySnapshot.forEach((d) => {
  const data = d.data();
  const isTrash = data.deleted === true;
  const deletedAt = data.deletedAt || 0;

  if(isTrash && (now - deletedAt > THIRTY_DAYS)){
    deleteDoc(doc(db, "notes", d.id));
    return;
  }
  if(isTrash){
    trashList.push({ id: d.id, ...data });
    const daysLeft = Math.ceil((THIRTY_DAYS - (now - deletedAt)) / (24*60*60*1000));
    trashHtml += `<div class="note" dir="auto" style="opacity:0.9; margin-bottom:20px !important; border-radius:15px !important; padding:12px !important;">
      <h3>${data.Title || data.title}</h3>
      <p>${data.Content || data.content}</p>
     <div dir="ltr" style="text-align:center !important; margin:8px 0 !important;">
  <span style="display:inline-block; background:#e6d48e; color:black; padding:6px 14px; border-radius:20px; font-size:13px; font-weight:bold;">🗑️ ${daysLeft} days left to restore</span>
    <button class="restoreBtn" data-id="${d.id}" style="background:#2e7d32; color:white; padding:7px 12px; border:none; border-radius:8px;">Restore</button>
      <button class="permDelBtn" data-id="${d.id}" style="background:#c0392b; color:white; padding:7px 12px; border:none; border-radius:8px;">Delete Permanently</button>
</div>
    </div>`;
  } else {
    notesList.push({ id: d.id, ...data });
    const index = notesList.length - 1;
    // SHARE BUTTON
    html += `<div class="note" dir="auto"><h3>${data.Title || data.title}</h3><p>${data.Content || data.content}</p><button class="shareBtn" data-title="${data.Title || data.title}" data-text="${data.Content || data.content}" style="background:#25D366; color:white; padding:7px 12px; border:none; border-radius:8px;">Share</button> <button class="editBtn" data-index="${index}">Edit</button> <button class="delBtn" data-id="${d.id}">Delete</button></div>`;
  }
});
document.getElementById("notes").innerHTML = html;
document.getElementById("trashNotes").innerHTML = trashHtml || "<p style='text-align:center; color:white;'>Trash is empty</p>";
document.getElementById("addBtn").addEventListener("click", async () => {
  const title = document.getElementById("titleInput").value;
  const content = document.getElementById("contentInput").value;
  if(title === "" || content === "") { alert("Pehle Title aur Content dono likho!"); return; }
  await addDoc(collection(db, "notes"), { Title: title, Content: content, deleted: false });
  location.reload();
});
const viewTrashBtn = document.getElementById("viewTrashBtn");
const backBtn = document.getElementById("backBtn");
const notesDiv = document.getElementById("notes");
const trashDiv = document.getElementById("trashNotes");
const searchInput = document.getElementById("searchInput");

// Jab View Trash pe click ho
viewTrashBtn.addEventListener("click", () => {
  notesDiv.style.display = "none";
  trashDiv.style.display = "block";
  searchInput.style.display = "none";

  viewTrashBtn.style.display = "none";
  backBtn.style.display = "block";
});

// Jab Back pe click ho
backBtn.addEventListener("click", () => {
  trashDiv.style.display = "none";
  notesDiv.style.display = "";
  searchInput.style.display = "block";

  backBtn.style.display = "none";
  viewTrashBtn.style.display = "block";
   window.scrollTo({ top: 0, behavior: "smooth" });
});
// ---- DELETE -> MOVE TO TRASH ----
let noteToDelete = null;
function showDeletePopup(id){ noteToDelete = id; document.getElementById('deletePopup').style.display = 'flex'; }
function closeDeletePopup(){ noteToDelete = null; document.getElementById('deletePopup').style.display = 'none'; }
async function confirmDeleteYes(){
  if(noteToDelete){
    await updateDoc(doc(db, "notes", noteToDelete), { deleted: true, deletedAt: Date.now() });
    location.reload();
  }
}
window.closeDeletePopup = closeDeletePopup;
window.confirmDeleteYes = confirmDeleteYes;
document.querySelectorAll(".delBtn").forEach((btn) => {
  btn.addEventListener("click", () => showDeletePopup(btn.getAttribute("data-id")));
});
document.getElementById('cancelNoBtn').addEventListener("click", closeDeletePopup);
document.getElementById('confirmYesBtn').addEventListener("click", confirmDeleteYes);
// ---- RESTORE ----
document.querySelectorAll(".restoreBtn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    await updateDoc(doc(db, "notes", btn.getAttribute("data-id")), { deleted: false, deletedAt: null });
    location.reload();
  });
});
// ---- PERMANENT DELETE WITH CUSTOM POPUP ----
let noteToPermDelete = null;
document.querySelectorAll(".permDelBtn").forEach((btn) => {
  btn.addEventListener("click", () => {
    noteToPermDelete = btn.getAttribute("data-id");
    document.getElementById('permPopup').style.display = 'flex';
  });
});
document.getElementById('permNoBtn').addEventListener("click", () => {
  noteToPermDelete = null;
  document.getElementById('permPopup').style.display = 'none';
});
document.getElementById('permYesBtn').addEventListener("click", async () => {
  if(noteToPermDelete){
    await deleteDoc(doc(db, "notes", noteToPermDelete));
    location.reload();
  }
});
document.getElementById('permPopup').addEventListener("click", (e) => {
  if(e.target.id === 'permPopup'){
    noteToPermDelete = null;
    document.getElementById('permPopup').style.display = 'none';
  }
});
// ---- EDIT ----
document.querySelectorAll(".editBtn").forEach((btn) => {
  btn.addEventListener("click", async () => {
    const index = btn.getAttribute("data-index");
    const note = notesList[index];
    const oldTitle = note.Title || note.title;
    const oldContent = note.Content || note.content;
    const noteDiv = btn.parentElement;
    noteDiv.innerHTML = `
   <input type="text" id="editTitle" value="${oldTitle}" dir="auto" style="width:100%; box-sizing:border-box; padding:10px 12px; margin:0 0 10px 0; word-spacing:8px; unicode-bidi:plaintext; text-align:start; background:#C9E2CC !important; border:1px solid #013220; border-radius:8px; color:#000;">
   <textarea id="editContent" dir="auto" style="width:100%; box-sizing:border-box; padding:10px 12px; margin:0; min-height:180px; line-height:2.2; word-spacing:10px; white-space:pre-wrap; unicode-bidi:plaintext; text-align:start; background:#C9E2CC !important;border:1px solid #013220; border-radius:8px;">${oldContent}</textarea>
      <button id="saveBtn" style="background:green; color:white; padding:8px 12px; border:none; border-radius:8px; margin-top:8px;">Save</button>
    `;
    document.getElementById("saveBtn").addEventListener("click", async () => {
      const newTitle = document.getElementById("editTitle").value;
      const newContent = document.getElementById("editContent").value;
      await updateDoc(doc(db, "notes", note.id), { Title: newTitle, Content: newContent });
      location.reload();
    });
  });
});
// ---- SHARE BUTTON----
document.addEventListener("click", async (e) => {
  if(e.target.classList.contains("shareBtn")){
    let title = e.target.getAttribute("data-title");
    let text = e.target.getAttribute("data-text");
    let shareText = title + "\n\n" + text + "\n\n- Islamic Diaries";
    if(navigator.share){
      try{ await navigator.share({title: title, text: shareText}); }catch(err){}
    } else {
      window.open("https://wa.me/?text=" + encodeURIComponent(shareText), "_blank");
    }
  }
});
// SEARCH FUNCTION
window.searchNotes = function() {
  let input = document.getElementById("searchInput").value.toLowerCase();
  let notesContainer = document.getElementById("notes");
  let notes = notesContainer.children;

  for (let i = 0; i < notes.length; i++) {
    let text = notes[i].innerText.toLowerCase();
    if (text.includes(input)) {
      notes[i].style.display = "block";
    } else {
      notes[i].style.display = "none";
    }
  }
}
