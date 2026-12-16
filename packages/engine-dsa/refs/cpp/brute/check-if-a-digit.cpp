string solve(string& ch) {
    string digits = "0123456789";
    for (size_t k = 0; k < digits.size(); k++)
        if (string(1, digits[k]) == ch) return "Digit";
    return "Not Digit";
}
