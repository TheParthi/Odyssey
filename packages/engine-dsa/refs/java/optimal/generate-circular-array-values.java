import java.util.*;

class Solution {
    public int[] solve(int[] arr, int[] steps, int startIndex) {
        int n = arr.length;
        int i = startIndex;
        int[] out = new int[steps.length + 1];
        out[0] = arr[i];
        for (int k = 0; k < steps.length; k++) {
            i = ((i + steps[k]) % n + n) % n;
            out[k + 1] = arr[i];
        }
        return out;
    }
}
