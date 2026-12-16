import java.util.*;

class Solution {
    public int[] solve(int[] values) {
        int[] arr = Arrays.copyOf(values, values.length);
        Arrays.sort(arr);
        int[] out = new int[values.length];
        int k = 0;
        for (int i = 0; i < values.length; i++) {
            out[i] = arr[k];
            k++;
        }
        return out;
    }
}
