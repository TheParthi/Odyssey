import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int n = values.length;
        int[] arr = new int[n];
        for (int p = 0; p < n; p++) arr[p] = values[p];
        for (int i = 0; i + 1 < n; i += 2) { int t = arr[i]; arr[i] = arr[i + 1]; arr[i + 1] = t; }
        return arr;
    }
}
