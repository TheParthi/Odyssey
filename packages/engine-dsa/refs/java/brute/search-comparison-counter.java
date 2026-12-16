import java.util.*;

class Solution {
    public int[][] solve(int[] arr, int[] queries) {
        int[][] out = new int[queries.length][];
        for (int q = 0; q < queries.length; q++) {
            int target = queries[q];
            int index = -1, seq = 0;
            for (int i = 0; i < arr.length; i++) {
                seq++;
                if (arr[i] == target) { index = i; break; }
            }
            int bin = 0, low = 0, high = arr.length - 1;
            while (low <= high) {
                bin++;
                int mid = low + (high - low) / 2;
                if (arr[mid] == target) break;
                else if (arr[mid] < target) low = mid + 1;
                else high = mid - 1;
            }
            out[q] = new int[]{index, seq, bin};
        }
        return out;
    }
}
