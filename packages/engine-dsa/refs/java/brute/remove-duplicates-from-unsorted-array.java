import java.util.*;

class Solution {
    public int[] solve(int[] arr) {
        int[] out = new int[arr.length];
        int size = 0;
        for (int i = 0; i < arr.length; i++) {
            boolean seen = false;
            for (int j = 0; j < size; j++) {
                if (out[j] == arr[i]) { seen = true; break; }
            }
            if (!seen) out[size++] = arr[i];
        }
        return Arrays.copyOf(out, size);
    }
}
