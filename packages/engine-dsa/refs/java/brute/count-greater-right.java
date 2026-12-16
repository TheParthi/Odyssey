import java.util.*;

class Solution {
    public int[] solve(int[] arr, int[] indices) {
        int[] out = new int[indices.length];
        for (int t = 0; t < indices.length; t++) {
            int q = indices[t], count = 0;
            for (int j = q + 1; j < arr.length; j++) if (arr[j] > arr[q]) count++;
            out[t] = count;
        }
        return out;
    }
}
