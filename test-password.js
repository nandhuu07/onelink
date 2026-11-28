const bcrypt = require("bcrypt");

async function testPassword() {
    const password = "MyTestPassword123";

    const hashedPassword = await bcrypt.hash(password, 10);

    console.log("Hashed password:", hashedPassword);

    const isMatch = await bcrypt.compare(
        password,
        hashedPassword
    );

    console.log("Password matches:", isMatch);
}

testPassword();