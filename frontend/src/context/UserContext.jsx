import React, { createContext, useContext, useState, useEffect } from 'react';

const UserContext = createContext();

export const UserProvider = ({ children }) => {
  const [userProfile, setUserProfile] = useState(() => {
    const saved = localStorage.getItem('talenttrail_profile');
    if (saved) {
      try { return JSON.parse(saved); } catch (e) { }
    }
    return {
      name: 'Alex Chen',
      role: 'Aspiring Data Scientist / AI Engineer',
      targetRole: 'Data Scientist',
      experienceYears: 2,
      skills: ['Python', 'SQL', 'Pandas', 'Scikit-Learn', 'Git'],
      savedJobIds: [],
    };
  });

  const [notifications, setNotifications] = useState([
    { id: 1, title: 'Model Updated', text: '5-Fold CV Salary regression model trained with R²=0.87', time: '10m ago', unread: true },
    { id: 2, title: 'Skill Trend Alert', text: 'Demand for PyTorch grew +34.2% in the latest quarter', time: '1h ago', unread: true },
    { id: 3, title: 'New Career Pathway', text: 'High transferability found between Data Analyst and Data Scientist', time: '3h ago', unread: false },
  ]);

  useEffect(() => {
    localStorage.setItem('talenttrail_profile', JSON.stringify(userProfile));
  }, [userProfile]);

  const updateSkills = (skills) => {
    const sanitized = Array.isArray(skills)
      ? skills.map(s => typeof s === 'string' ? s : s?.skill || String(s)).filter(Boolean)
      : [];
    setUserProfile(prev => ({ ...prev, skills: sanitized }));
  };

  const addSkill = (skill) => {
    const skillName = typeof skill === 'string' ? skill : skill?.skill || String(skill || '');
    if (skillName) {
      setUserProfile(prev => {
        const cleanList = prev.skills.map(s => typeof s === 'string' ? s : s?.skill || String(s));
        if (!cleanList.includes(skillName)) {
          return { ...prev, skills: [...cleanList, skillName] };
        }
        return { ...prev, skills: cleanList };
      });
    }
  };

  const removeSkill = (skill) => {
    const skillName = typeof skill === 'string' ? skill : skill?.skill || String(skill || '');
    setUserProfile(prev => ({
      ...prev,
      skills: prev.skills
        .map(s => typeof s === 'string' ? s : s?.skill || String(s))
        .filter(s => s !== skillName),
    }));
  };

  const setTargetRole = (targetRole) => {
    setUserProfile(prev => ({ ...prev, targetRole }));
  };

  const toggleSaveJob = (jobId) => {
    setUserProfile(prev => {
      const exists = prev.savedJobIds.includes(jobId);
      return {
        ...prev,
        savedJobIds: exists
          ? prev.savedJobIds.filter(id => id !== jobId)
          : [...prev.savedJobIds, jobId],
      };
    });
  };

  return (
    <UserContext.Provider
      value={{
        userProfile,
        setUserProfile,
        updateSkills,
        addSkill,
        removeSkill,
        setTargetRole,
        toggleSaveJob,
        notifications,
        setNotifications,
      }}
    >
      {children}
    </UserContext.Provider>
  );
};

export const useUser = () => useContext(UserContext);
