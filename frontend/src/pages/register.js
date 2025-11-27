import { useState } from "react";
import axios from "axios";
import { useNavigate, Link } from "react-router-dom";
import { API_BASE_URL } from '../config';
export default function Register() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const res = await axios.post(`${API_BASE_URL}/api/auth/register`, {
        username,
        email,
        password,
      });
      alert(res.data.message);
      navigate("/login");
    } catch (err) {
      alert(err.response?.data?.message || "Registration failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fade-in" style={styles.container}>
      <div className="glass slide-up" style={styles.formContainer}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.logo}>🚀</div>
          <h1 style={styles.title}>Create Account</h1>
          <p style={styles.subtitle}>Join the conversation</p>
        </div>

        {/* Form */}
        <form onSubmit={handleRegister} style={styles.form}>
          <div style={styles.inputGroup}>
            <input
              className="input-field"
              placeholder="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              style={styles.input}
            />
          </div>
          
          <div style={styles.inputGroup}>
            <input
              className="input-field"
              placeholder="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
            {isLoading ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        {/* Footer */}
        <div style={styles.footer}>
          <p style={styles.footerText}>
            Already have an account?{" "}
            <Link to="/login" style={styles.link}>
              Sign in here
            </Link>
          </p>
        </div>
      </div>

      {/* Background Effects */}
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