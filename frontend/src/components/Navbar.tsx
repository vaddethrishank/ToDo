import { Link } from "react-router-dom";
import { useNavigate } from "react-router-dom";
function Navbar() {
 const navigate = useNavigate();
   function handleLogout(){
        localStorage.removeItem("token")
        navigate("/");
  };
  return (
    <nav>
      <Link to="/">Home</Link>

      {" | "}

      <Link to="/dashboard">Dashboard</Link>

      {" | "}

      <button onClick ={handleLogout} >Logout</button>
    </nav>
  );
}

export default Navbar;