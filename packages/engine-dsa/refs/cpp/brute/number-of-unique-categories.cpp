static int findCat(vector<int>& parent, int x) {
    while (parent[x] != x) x = parent[x];
    return x;
}

int solve(vector<int>& categories) {
    int n = categories.size();
    vector<int> parent(n);
    for (int i = 0; i < n; i++) parent[i] = i;
    for (int i = 0; i < n; i++)
        for (int j = i + 1; j < n; j++)
            if (categories[i] == categories[j]) parent[findCat(parent, j)] = findCat(parent, i);
    int count = 0;
    for (int i = 0; i < n; i++) if (parent[i] == i) count++;
    return count;
}
