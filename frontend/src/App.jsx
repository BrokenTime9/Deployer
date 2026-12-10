import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [data, setData] = useState(null);

  useEffect(() => {
    fetch("http://127.0.0.1:8000/api/health/")
      .then((response) => response.json())
      .then((result) => setData(result))
      .catch((error) => console.error(error));
  }, []);

  console.log(data);

  return (
    <div>
      <h1>Deployer</h1>

      {data ? <p> {data.message} </p> : <p> Connecting to backend...</p>}
    </div>
  );
}

export default App;
