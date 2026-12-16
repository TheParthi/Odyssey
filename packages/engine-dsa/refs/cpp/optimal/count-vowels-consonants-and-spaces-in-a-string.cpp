vector<int> solve(string& s) {
    int vowels = 0, consonants = 0, spaces = 0;
    for (char ch : s) {
        char low = (ch >= 'A' && ch <= 'Z') ? ch + 32 : ch;
        if (low == 'a' || low == 'e' || low == 'i' || low == 'o' || low == 'u') vowels++;
        else if (low >= 'a' && low <= 'z') consonants++;
        else if (ch == ' ') spaces++;
    }
    return {vowels, consonants, spaces};
}
