int solve(string& s) {
    string letters;
    for (char ch : s) if (letters.find(ch) == string::npos) letters += ch;
    vector<int> counts;
    for (char l : letters) {
        int c = 0;
        for (char ch : s) if (ch == l) c++;
        counts.push_back(c);
    }
    int total = 0, d = counts.size();
    for (int rank = 0; rank < d; rank++) {
        int top = 0;
        for (int k = 1; k < d; k++) if (counts[k] > counts[top]) top = k;
        total += counts[top] * (rank / 9 + 1);
        counts[top] = -1;
    }
    return total;
}
