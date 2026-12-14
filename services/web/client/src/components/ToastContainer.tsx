"use client";

import { ToastContainer } from "react-toastify";
import "@/app/(app)/[locale]/globals.css";

const CustomToastContainer = () => {
  return (
    <ToastContainer
      position="bottom-right"
      autoClose={2000}
      hideProgressBar
      closeButton={false}
      className={"mb-20 sm:mb-10"}
    />
  );
};

export default CustomToastContainer;
