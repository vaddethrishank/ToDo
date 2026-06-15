import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";

function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(""); // Clear any previous errors

    try {
      const response = await axios.post(
        `${import.meta.env.VITE_API_URL}/login`,
        {
          email,
          password,
        }
      );

      // 1. Extract the token from the Go backend's response
      const token = response.data.token;
    console.log(token);
      // 2. Save the token to the browser's Local Storage
     localStorage.setItem("token", token);

      // Optional: Clear the form
      setEmail("");
      setPassword("");
      
      // 3. Redirect the user to the main dashboard or home page
      // (Change "/dashboard" to whatever your main route is going to be)
      navigate("/dashboard"); 
      
    } catch (error: any) {
      // Display the exact error message sent from your Go backend
      setErrorMessage(
        error.response?.data?.error || "Login failed. Please try again."
      );
    }
  };

  return (
    <div>
      <h1>Login</h1>

      {/* Display errors if there are any */}
      {errorMessage && (
        <div style={{ color: "red", marginBottom: "10px" }}>
          {errorMessage}
        </div>
      )}

      <form onSubmit={handleLogin}>
        <div>
          <label>Email</label>
          <br />
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <br />

        <div>
          <label>Password</label>
          <br />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <br />

        <button type="submit">Login</button>
      </form>

      <p style={{ marginTop: "20px" }}>
        Don't have an account? <Link to="/register">Register here</Link>
      </p>
    </div>
  );
}

export default Login;