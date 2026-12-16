string solve(string& str1, string& str2) {
    vector<char> chars;
    for (size_t i = 0; i < str1.size(); i++) chars.push_back(str1[i]);
    for (size_t j = 0; j < str2.size(); j++) chars.push_back(str2[j]);
    return string(chars.begin(), chars.end());
}
