import React, { useEffect, useState } from 'react';
import { getEmployeeAvatarUrl } from '../utils/avatar';
import { getInitials } from '../utils/formatters';

interface EmployeeAvatarProps {
  fullName: string;
  seedKey?: string;
  avatarColor?: string;
  sizeClass?: string;
  roundedClass?: string;
  textClass?: string;
  ringClass?: string;
}

export const EmployeeAvatar: React.FC<EmployeeAvatarProps> = ({
  fullName,
  seedKey,
  avatarColor = '#4F46E5',
  sizeClass = 'w-10 h-10',
  roundedClass = 'rounded-xl',
  textClass = 'text-xs',
  ringClass = 'ring-1 ring-slate-200/80',
}) => {
  const avatarSrc = getEmployeeAvatarUrl(fullName, seedKey);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarSrc]);

  if (imgFailed) {
    return (
      <div
        className={`${sizeClass} ${roundedClass} ${ringClass} flex items-center justify-center font-bold text-white shrink-0 ${textClass}`}
        style={{ backgroundColor: avatarColor || '#4F46E5' }}
        aria-label={`Avatar inisial ${fullName}`}
      >
        {getInitials(fullName)}
      </div>
    );
  }

  return (
    <img
      src={avatarSrc}
      alt={`Foto profil ${fullName || 'Karyawan'}`}
      referrerPolicy="no-referrer"
      onError={() => setImgFailed(true)}
      className={`${sizeClass} ${roundedClass} ${ringClass} object-cover object-top bg-slate-100 shrink-0`}
    />
  );
};
