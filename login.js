
const API_URL = "https://script.google.com/macros/s/AKfycbyzutEAMnW_97VZpPvGqKGiZa3psQHwUE_AB3Yxvby1f0l6APEE7gWnGMt20wGkHIGs/exec";

const STUDENT_TOKEN_KEY = "RAAGASREE_STUDENT_TOKEN";
const STUDENT_DATA_KEY = "RAAGASREE_STUDENT_DATA";

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const hallTicketInput = document.getElementById("hallTicket");
const passwordInput = document.getElementById("password");

const loginButton = loginForm.querySelector('button[type="submit"]');
const buttonText = loginButton.querySelector(".button-text");

const togglePassword = document.getElementById("togglePassword");

// PASSWORD SHOW / HIDE

togglePassword.addEventListener("click", function () {

  const isHidden = passwordInput.type === "password";

  passwordInput.type = isHidden ? "text" : "password";

  togglePassword.textContent = isHidden ? "HIDE" : "SHOW";

  togglePassword.setAttribute(
    "aria-label",
    isHidden ? "Hide password" : "Show password"
  );

  togglePassword.setAttribute(
    "aria-pressed",
    String(isHidden)
  );

});

// MESSAGE DISPLAY

function showMessage(message, type) {

  loginMessage.textContent = message;
  loginMessage.className = "message " + type;
  loginMessage.style.display = "block";

}

function clearMessage() {

  loginMessage.textContent = "";
  loginMessage.className = "message";
  loginMessage.style.display = "none";

}

// BUTTON STATE

function setLoading(loading) {

  loginButton.disabled = loading;

  buttonText.textContent = loading
    ? "VERIFYING YOUR DETAILS..."
    : "SIGN IN TO YOUR ACCOUNT";

}

// API CONNECTION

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

    throw new Error("SERVER_ERROR");

  }

  let data;

  try {

    data = JSON.parse(responseText);

  } catch (error) {

    throw new Error("SERVER_RESPONSE_ERROR");

  }

  if (!data.success) {

    throw new Error(
      data.message || data.error || "INVALID_CREDENTIALS"
    );

  }

  return data;

}

// FRIENDLY ERROR MESSAGES

function getFriendlyError(error) {

  const message = String(error.message || error).toLowerCase();

  if (
    message.includes("hall ticket") ||
    message.includes("hallticket") ||
    message.includes("student not found")
  ) {

    return "Invalid Hall Ticket Number. Please check your number.";

  }

  if (
    message.includes("incorrect password") ||
    message.includes("wrong password") ||
    message.includes("invalid password") ||
    message.includes("password incorrect")
  ) {

    return "Incorrect password. Please try again.";

  }

  if (
    message.includes("invalid_credentials") ||
    message.includes("login verification failed") ||
    message.includes("invalid login")
  ) {

    return "Invalid Hall Ticket Number or password. Please check your details.";

  }

  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("server_error")
  ) {

    return "Unable to connect to the server. Please check your internet connection and try again.";

  }

  if (message.includes("server_response_error")) {

    return "Unable to verify your login. Please try again later.";

  }

  return "Login could not be completed. Please try again or contact the school office.";

}

// LOGIN SUBMISSION

loginForm.addEventListener("submit", async function(event) {

  event.preventDefault();

  clearMessage();

  const hallTicketNumber = hallTicketInput.value
    .trim()
    .toUpperCase();

  // Do not trim the password; verify the exact entered value.
  const password = passwordInput.value;

  if (!hallTicketNumber || !password) {

    showMessage(
      "Please enter your Hall Ticket Number and password.",
      "error"
    );

    return;

  }

  setLoading(true);

  showMessage(
    "Verifying your login details. Please wait...",
    "info"
  );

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

    if (!data.token || !data.student) {

      throw new Error("INVALID_LOGIN_RESPONSE");

    }

    localStorage.setItem(
      STUDENT_TOKEN_KEY,
      data.token
    );

    localStorage.setItem(
      STUDENT_DATA_KEY,
      JSON.stringify(data.student)
    );

    // Verify saved student session.

    const savedToken = localStorage.getItem(STUDENT_TOKEN_KEY);
    const savedStudent = localStorage.getItem(STUDENT_DATA_KEY);

    if (!savedToken || !savedStudent) {

      throw new Error("SESSION_SAVE_ERROR");

    }

    showMessage(
      "Login successful! Opening your dashboard...",
      "success"
    );

    buttonText.textContent = "LOGIN SUCCESSFUL";

    window.location.href = "./exam.html";

  } catch (error) {

    console.error("Student login failed:", error);

    let friendlyMessage;

    if (
      error.message === "INVALID_LOGIN_RESPONSE" ||
      error.message === "SESSION_SAVE_ERROR"
    ) {

      friendlyMessage =
        "Unable to complete your login. Please try again.";

    } else {

      friendlyMessage = getFriendlyError(error);

    }

    showMessage(friendlyMessage, "error");

    setLoading(false);

  }

});
