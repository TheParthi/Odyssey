vector<int> solve(vector<int>& arr1, vector<int>& arr2, vector<int>& arr3) {
    vector<int> out;
    for (int x : arr1) {
        bool in2 = false;
        for (int y : arr2) if (y == x) in2 = true;
        bool in3 = false;
        for (int z : arr3) if (z == x) in3 = true;
        if (in2 && in3) out.push_back(x);
    }
    return out;
}
