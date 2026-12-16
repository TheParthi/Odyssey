bool solve(string& str1, string& str2) {
    if (str1 == str2) {
        return true;
    }
    int n = str1.size();
    for (int i = 0; i < n; i++) {
        for (int j = i + 1; j < n; j++) {
            if (str1[i] == str1[j] && str2[i] != str2[j]) {
                return false;
            }
        }
    }
    int distinct = 0;
    for (int i = 0; i < (int)str2.size(); i++) {
        if ((int)str2.find(str2[i]) == i) {
            distinct++;
        }
    }
    return distinct < 26;
}
