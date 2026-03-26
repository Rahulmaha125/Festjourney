document.querySelector("form").addEventListener("submit", (event) => {
    let pass = document.getElementById("password").value;
    let confirm = document.getElementById("confirm_password").value;

    if (pass !== confirm) {
        event.preventDefault();
        alert("Password आणि Confirm Password जुळत नाही. कृपया पुन्हा तपासा.");
    }
});
