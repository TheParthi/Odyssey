import java.util.*;

class Solution {
    public int[] solve(int[] values, int left, int right) {
        int n = values.length;
        int[] val = values.clone();
        ArrayDeque<Integer> stack = new ArrayDeque<>();
        for (int p = 0, pos = 1; p < n; p++, pos++) if (pos >= left && pos <= right) stack.push(val[p]);
        for (int p = 0, pos = 1; p < n; p++, pos++) if (pos >= left && pos <= right) val[p] = stack.pop();
        return val;
    }
}
