// utils/groupHelpers.js
const getMemberId = (member) => {
  const id =
    member?.user?._id ||
    member?.user ||
    member?._id ||
    member;

  return id ? String(id) : "";
};

const isGroupMember = (group, userId) => {
  if (!group || !Array.isArray(group.members)) return false;
  return group.members.some(
    (member) => getMemberId(member) === String(userId)
  );
};

module.exports = { getMemberId, isGroupMember };