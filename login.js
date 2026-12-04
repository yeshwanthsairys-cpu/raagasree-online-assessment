const API_URL = "https://script.google.com/macros/s/AKfycbyzutEAMnW_97VZpPvGqKGiZa3psQHwUE_AB3Yxvby1f0l6APEE7gWnGMt20wGkHIGs/exec";

const STUDENT_TOKEN_KEY = "RAAGASREE_STUDENT_TOKEN";
const STUDENT_DATA_KEY = "RAAGASREE_STUDENT_DATA";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const loginButton = document.getElementById("loginButton");
const hallTicketInput = document.getElementById("hallTicket");
const passwordInput = document.getElementById("password");
const togglePassword = document.getElementById("togglePassword");

// Show or hide password
togglePassword.addEventListener("click", function () {
  const isPassword = passwordInput.type === "password";

  passwordInput.type = isPassword ? "text" : "password";
  togglePassword.textContent = isPassword ? "HIDE" : "SHOW";
  togglePassword.setAttribute("aria-label", isPassword ? "Hide password" : "Show password");
  togglePassword.setAttribute("aria-pressed", String(isPassword));
});

// Display login messages
function showMessage(message, type = "info") {
  loginMessage.textContent = message;
  loginMessage.className = "message show " + type;
}

function clearMessage() {
  loginMessage.textContent = "";
  loginMessage.className = "message";
}

// Connect to Google Apps Script
async function studentApi(payload) {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "text/plain;charset=utf-8"
    },
    body: JSON.stringify(payload)
  });

  const responseText = await response.text();

  if (!response.ok) {
    throw new Error("Server error. Please try again later.");
  }

  let data;

  try {
    data = JSON.parse(responseText);
  } catch (error) {
    throw new Error(
      "Invalid server response. Please contact the school administrator."
    );
  }

  if (!data.success) {
    throw new Error(
      data.message || data.error || "Login failed. Please check your details."
    );
  }

  return data;
}

// Student login
loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const hallTicketNumber = hallTicketInput.value.trim().toUpperCase();

  // Do not trim the password; spaces can be part of a password.
  const password = passwordInput.value;

  if (!hallTicketNumber) {
    showMessage("Please enter your Hall Ticket Number.", "error");
    hallTicketInput.focus();
    return;
  }

  if (!password) {
    showMessage("Please enter your examination password.", "error");
    passwordInput.focus();
    return;
  }

  loginButton.disabled = true;
  loginButton.querySelector("span:first-child").textContent = "VERIFYING DETAILS...";
  showMessage("Verifying your login details. Please wait...", "info");

  try {
    const data = await studentApi({
      action: "studentLogin",
      hallTicketNumber: hallTicketNumber,
      password: password
    });

    if (!data.token) {
      throw new Error("Login response does not contain a student token.");
    }

    if (!data.student) {
      throw new Error("Login response does not contain student details.");
    }

    // Save student session
    localStorage.setItem(STUDENT_TOKEN_KEY, data.token);
    localStorage.setItem(
      STUDENT_DATA_KEY,
      JSON.stringify(data.student)
    );

    // Confirm session was saved
    if (
      !localStorage.getItem(STUDENT_TOKEN_KEY) ||
      !localStorage.getItem(STUDENT_DATA_KEY)
    ) {
      throw new Error("Unable to save login details in this browser.");
    }

    showMessage("Login successful! Opening your student portal...", "success");

    loginButton.querySelector("span:first-child").textContent = "LOGIN SUCCESSFUL";

    // Open examination dashboard
    window.location.href = "./exam.html";

  } catch (error) {
    console.error("STUDENT LOGIN ERROR:", error);

    showMessage(
      error.message || "Unable to login. Please try again.",
      "error"
    );

    loginButton.disabled = false;
    loginButton.querySelector("span:first-child").textContent = "CONTINUE TO PORTAL";
  }
});

// Clear old error when the student starts correcting details
hallTicketInput.addEventListener("input", clearMessage);
passwordInput.addEventListener("input", clearMessage);
