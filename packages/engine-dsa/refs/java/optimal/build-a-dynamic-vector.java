import java.util.*;

class Solution {
    public String solve(int[] nums) {
        int capacity = 1, size = 0;
        int[] data = new int[capacity];
        for (int x : nums) {
            if (size == capacity) {
                capacity *= 2;
                int[] bigger = new int[capacity];
                for (int k = 0; k < size; k++) bigger[k] = data[k];
                data = bigger;
            }
            data[size++] = x;
        }
        StringBuilder sb = new StringBuilder();
        for (int k = 0; k < size; k++) {
            if (k > 0) sb.append(' ');
            sb.append(data[k]);
        }
        return sb.toString();
    }
}
