int solve(vector<string>& words) {
    int best = 0;
    for (size_t i = 0; i < words.size(); i++) {
        for (size_t j = i + 1; j < words.size(); j++) {
            bool shared = false;
            for (char ch : words[i]) if (words[j].find(ch) != string::npos) shared = true;
            int p = (int)(words[i].size() * words[j].size());
            if (!shared && p > best) best = p;
        }
    }
    return best;
}
