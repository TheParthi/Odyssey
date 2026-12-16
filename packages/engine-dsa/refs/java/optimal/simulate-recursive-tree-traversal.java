import java.util.*;

class Solution {
    public String[] solve(int root, int[][] children) {
        List<String> logs = new ArrayList<>();
        ArrayDeque<int[]> stack = new ArrayDeque<>();
        int deepest = 0;
        if (root != -1) stack.push(new int[] { root, 0, 0 });
        while (!stack.isEmpty()) {
            int[] f = stack.peek();
            if (f[2] == 0) { logs.add("ENTER " + f[0] + " " + f[1]); deepest = Math.max(deepest, stack.size()); }
            if (f[2] == 2) { logs.add("EXIT " + f[0] + " " + f[1]); stack.pop(); }
            else {
                int child = children[f[0]][f[2]];
                f[2]++;
                if (child != -1) stack.push(new int[] { child, f[1] + 1, 0 });
            }
        }
        logs.add("DEPTH " + deepest);
        return logs.toArray(new String[0]);
    }
}
