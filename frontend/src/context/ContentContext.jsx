import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { getContent } from "@/lib/api";

const ContentContext = createContext(null);

export const ContentProvider = ({ children }) => {
  const [content, setContent] = useState(null);
  const refresh = useCallback(() => {
    getContent().then(setContent).catch(() => {});
  }, []);
  useEffect(() => { refresh(); }, [refresh]);
  return <ContentContext.Provider value={{ content, refresh }}>{children}</ContentContext.Provider>;
};

export const useContent = () => useContext(ContentContext);
