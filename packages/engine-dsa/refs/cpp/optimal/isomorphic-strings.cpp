bool solve(string& s, string& t) {
    unordered_map<char, char> sToT, tToS;
    for (size_t i = 0; i < s.size(); i++) {
        char a = s[i], b = t[i];
        if ((sToT.count(a) && sToT[a] != b) || (tToS.count(b) && tToS[b] != a)) return false;
        sToT[a] = b;
        tToS[b] = a;
    }
    return true;
}
