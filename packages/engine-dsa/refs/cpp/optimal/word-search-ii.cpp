struct WNode { WNode* next[26] = {}; string word; };
static void wsDfs(vector<string>& g, int r, int c, WNode* n, set<string>& found) {
    if (r < 0 || c < 0 || r >= (int)g.size() || c >= (int)g[r].size()) return;
    char ch = g[r][c];
    if (ch == '#' || !n->next[ch - 'a']) return;
    n = n->next[ch - 'a'];
    if (!n->word.empty()) found.insert(n->word);
    g[r][c] = '#';
    wsDfs(g, r + 1, c, n, found); wsDfs(g, r - 1, c, n, found); wsDfs(g, r, c + 1, n, found); wsDfs(g, r, c - 1, n, found);
    g[r][c] = ch;
}
vector<string> solve(vector<string>& board, vector<string>& words) {
    WNode* root = new WNode();
    for (auto& w : words) {
        WNode* n = root;
        for (char c : w) { if (!n->next[c - 'a']) n->next[c - 'a'] = new WNode(); n = n->next[c - 'a']; }
        n->word = w;
    }
    vector<string> g = board;
    set<string> found;
    for (int r = 0; r < (int)g.size(); r++) for (int c = 0; c < (int)g[r].size(); c++) wsDfs(g, r, c, root, found);
    return vector<string>(found.begin(), found.end());
}
