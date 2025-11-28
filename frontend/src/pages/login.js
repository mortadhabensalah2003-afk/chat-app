import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { API_BASE_URL } from '../config';

export default function Login() {
  const [emailOrUsername, setEmailOrUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      console.log("Sending login request...");
      const res = await axios.post(`${API_BASE_URL}/api/auth/login`, {
        emailOrUsername,
        password,
      });
      
      console.log("Login response:", res.data);
      localStorage.setItem("token", res.data.token);
      localStorage.setItem("userId", res.data.userId);
      localStorage.setItem("username", res.data.username);
      navigate("/chat");
    } catch (err) {
      console.error("Login error details:", err);
      console.error("Error response:", err.response);
      
      if (err.code === "ERR_NETWORK") {
        alert("Cannot connect to server. Make sure the backend is running on localhost:5000");
      } else if (err.response?.data?.message) {
        alert(err.response.data.message);
      } else {
        alert("Login failed: " + err.message);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fade-in" style={styles.container}>
      <div className="glass slide-up" style={styles.formContainer}>
        <div style={styles.header}>
          <div style={styles.logo}>💬</div>
          <h1 style={styles.title}>Welcome Back</h1>
          <p style={styles.subtitle}>Sign in to continue the conversation</p>
        </div>

        <form onSubmit={handleLogin} style={styles.form}>
          <div style={styles.inputGroup}>
            <input
              className="input-field"
              placeholder="Email or Username"
              value={emailOrUsername}
              onChange={(e) => setEmailOrUsername(e.target.value)}
              required
              style={styles.input}
            />
          </div>
          
          <div style={styles.inputGroup}>
            <input
              className="input-field"
              placeholder="Password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              style={styles.input}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary"
            disabled={isLoading}
            style={styles.button}
          >
            {isLoading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div style={styles.footer}>
          <p style={styles.footerText}>
            Don't have an account?{" "}
            <Link to="/register" style={styles.link}>
              Create one here
            </Link>
          </p>
        </div>
      </div>

      <div style={styles.background}>
        <div style={styles.blob1}></div>
        <div style={styles.blob2}></div>
      </div>
    </div>
  );
}

const styles = {
  container: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "20px",
    position: "relative",
    overflow: "hidden",
  },
  formContainer: {
    width: "100%",
    maxWidth: "400px",
    padding: "40px 30px",
    textAlign: "center",
    zIndex: 2,
  },
  header: {
    marginBottom: "30px",
  },
  logo: {
    fontSize: "48px",
    marginBottom: "16px",
  },
  title: {
    fontSize: "28px",
    fontWeight: "700",
    marginBottom: "8px",
    background: "linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))",
    WebkitBackgroundClip: "text",
    WebkitTextFillColor: "transparent",
    backgroundClip: "text",
  },
  subtitle: {
    color: "var(--text-secondary)",
    fontSize: "14px",
  },
  form: {
    display: "flex",
    flexDirection: "column",
    gap: "20px",
  },
  inputGroup: {
    textAlign: "left",
  },
  input: {
    width: "100%",
  },
  button: {
    width: "100%",
    marginTop: "10px",
  },
  footer: {
    marginTop: "30px",
    paddingTop: "20px",
    borderTop: "1px solid var(--border)",
  },
  footerText: {
    color: "var(--text-secondary)",
    fontSize: "14px",
  },
  link: {
    color: "var(--accent-secondary)",
    textDecoration: "none",
    fontWeight: "600",
  },
  background: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1,
  },
  blob1: {
    position: "absolute",
    top: "10%",
    left: "10%",
    width: "300px",
    height: "300px",
    background: "linear-gradient(135deg, var(--accent-primary), transparent)",
    borderRadius: "50%",
    filter: "blur(40px)",
    opacity: 0.3,
  },
  blob2: {
    position: "absolute",
    bottom: "10%",
    right: "10%",
    width: "250px",
    height: "250px",
    background: "linear-gradient(135deg, var(--accent-secondary), transparent)",
    borderRadius: "50%",
    filter: "blur(40px)",
    opacity: 0.3,
  },
};