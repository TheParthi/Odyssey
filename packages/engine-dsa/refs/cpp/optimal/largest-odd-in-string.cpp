string solve(string& s) {
    int end = (int)s.size() - 1;
    while (end >= 0 && (s[end] - '0') % 2 == 0) end--;
    int start = 0;
    while (start <= end && s[start] == '0') start++;
    return s.substr(start, end + 1 - start);
}
