import React from "react";
import { createRoot } from "react-dom/client";
import AccountBoundary from "./account/AccountBoundary";
import "./index.css";
createRoot(document.getElementById("root")!).render(<AccountBoundary />);
