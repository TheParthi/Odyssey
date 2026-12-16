string solve(string& s) {
    string chars = s;
    int left = 0, right = (int)chars.size() - 1;
    while (left < right) {
        char t = chars[left];
        chars[left] = chars[right];
        chars[right] = t;
        left++;
        right--;
    }
    return chars;
}
