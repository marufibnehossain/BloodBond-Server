import { readFileSync } from "node:fs";

export const districts = JSON.parse(readFileSync(new URL("../data/districts.json", import.meta.url), "utf8"));
export const upazilas = JSON.parse(readFileSync(new URL("../data/upazilas.json", import.meta.url), "utf8"));

export const isValidLocation = (districtId, upazilaId) => {
    return districts.some(district => district.id === districtId) && upazilas.some(upazila => upazila.id === upazilaId && upazila.district_id === districtId);
};

export const getDistrictName = (districtId) => {
    return districts.find(district => district.id === districtId)?.name ?? "";
};

export const getUpazilaName = (upazilaId) => {
    return upazilas.find(upazila => upazila.id === upazilaId)?.name ?? "";
};