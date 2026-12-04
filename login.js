const API_URL = "https://script.google.com/macros/s/AKfycbyzutEAMnW_97VZpPvGqKGiZa3psQHwUE_AB3Yxvby1f0l6APEE7gWnGMt20wGkHIGs/exec";

const STUDENT_TOKEN_KEY = "RAAGASREE_STUDENT_TOKEN";
const STUDENT_DATA_KEY = "RAAGASREE_STUDENT_DATA";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");
const hallTicketInput = document.getElementById("hallTicket");
const passwordInput = document.getElementById("password");
const loginButton = loginForm.querySelector('button[type="submit"]');
const togglePassword = document.getElementById("togglePassword");

// Show / hide password without changing the login process.
togglePassword.addEventListener("click", function () {
  const showPassword = passwordInput.type === "password";
  passwordInput.type = showPassword ? "text" : "password";
  togglePassword.textContent = showPassword ? "HIDE" : "SHOW";
  togglePassword.setAttribute("aria-label", showPassword ? "Hide password" : "Show password");
  togglePassword.setAttribute("aria-pressed", String(showPassword));
});

function showMessage(message, type) {
  loginMessage.textContent = message;
  loginMessage.className = "message show " + type;
}

function clearMessage() {
  loginMessage.textContent = "";
  loginMessage.className = "message";
}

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
    throw new Error("Unable to contact the login server. Please try again.");
  }

  let data;
  try {
    data = JSON.parse(responseText);
  } catch (error) {
    throw new Error("The server returned an invalid response. Please contact the school office.");
  }

  if (!data.success) {
    // Shows the message returned by Apps Script, including specific
    // hall-ticket/password errors if the backend provides them.
    throw new Error(data.message || data.error || "Login failed. Please check your details.");
  }

  return data;
}

loginForm.addEventListener("submit", async function (event) {
  event.preventDefault();

  const hallTicketNumber = hallTicketInput.value.trim().toUpperCase();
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
  loginButton.textContent = "VERIFYING...";
  showMessage("Verifying your login details. Please wait...", "info");

  // Clear any previous student session before attempting a new login.
  localStorage.removeItem(STUDENT_TOKEN_KEY);
  localStorage.removeItem(STUDENT_DATA_KEY);
  sessionStorage.removeItem(STUDENT_TOKEN_KEY);
  sessionStorage.removeItem(STUDENT_DATA_KEY);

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

    localStorage.setItem(STUDENT_TOKEN_KEY, data.token);
    localStorage.setItem(STUDENT_DATA_KEY, JSON.stringify(data.student));

    if (
      !localStorage.getItem(STUDENT_TOKEN_KEY) ||
      !localStorage.getItem(STUDENT_DATA_KEY)
    ) {
      throw new Error("Unable to save login details in this browser.");
    }

    showMessage("Login successful! Opening your examination dashboard...", "success");
    loginButton.textContent = "LOGIN SUCCESSFUL";

    window.location.href = "./exam.html";

  } catch (error) {
    console.error("STUDENT LOGIN ERROR:", error);
    showMessage(error.message || "Unable to login. Please try again.", "error");

    loginButton.disabled = false;
    loginButton.textContent = "CONTINUE TO LOGIN →";
  }
});

hallTicketInput.addEventListener("input", clearMessage);
passwordInput.addEventListener("input", clearMessage);
