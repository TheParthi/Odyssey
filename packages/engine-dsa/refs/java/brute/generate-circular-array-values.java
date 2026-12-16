import java.util.*;

class Solution {
    public int[] solve(int[] arr, int[] steps, int startIndex) {
        int n = arr.length;
        int[] out = new int[steps.length + 1];
        int i = startIndex;
        out[0] = arr[i];
        for (int s = 0; s < steps.length; s++) {
            int jump = steps[s];
            for (int k = 0; k < Math.abs(jump); k++) {
                if (jump > 0) i = i + 1 == n ? 0 : i + 1;
                else i = i == 0 ? n - 1 : i - 1;
            }
            out[s + 1] = arr[i];
        }
        return out;
    }
}
