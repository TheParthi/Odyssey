vector<int> solve(vector<int>& arr) {
    vector<int> out;
    for (int i = 0; i < (int)arr.size(); i++) {
        bool seen = false;
        for (int j = 0; j < (int)out.size(); j++) {
            if (out[j] == arr[i]) { seen = true; break; }
        }
        if (!seen) out.push_back(arr[i]);
    }
    return out;
}
