vector<int> solve(vector<int>& arr1, vector<int>& arr2, vector<int>& arr3) {
    vector<int> out;
    size_t i = 0, j = 0, k = 0;
    while (i < arr1.size() && j < arr2.size() && k < arr3.size()) {
        int a = arr1[i], b = arr2[j], c = arr3[k];
        if (a == b && b == c) { out.push_back(a); i++; j++; k++; }
        else {
            int low = min({a, b, c});
            if (a == low) i++;
            if (b == low) j++;
            if (c == low) k++;
        }
    }
    return out;
}
