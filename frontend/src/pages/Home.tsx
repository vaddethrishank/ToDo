import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
function Home(){
    const navigate = useNavigate();

     useEffect(() => {
    const token = localStorage.getItem("token");

    if (token) {
      navigate("/dashboard");
    }
  }, []);


    return (
        <div>
            <h1>TO DO App</h1>
            <button onClick={()=>navigate("/login")} >Login</button>
            <button onClick = {()=>navigate("/register")} >Register</button>
        </div>
    );
}

export default Home;