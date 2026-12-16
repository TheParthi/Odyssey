import java.util.*;

class Solution {
    public int[] solve(int n, Op[] ops) {
        int[][][] cells = new int[n][n][n];
        List<Integer> answers = new ArrayList<>();
        for (Op o : ops) {
            if (o.op.equals("activate")) cells[o.a1][o.a2][o.a3] = 1;
            else if (o.op.equals("deactivate")) cells[o.a1][o.a2][o.a3] = 0;
            else {
                int best = n - 1, bestCount = -1;
                for (int x = n - 1; x >= 0; x--) {
                    int count = 0;
                    for (int y = 0; y < n; y++) for (int z = 0; z < n; z++) count += cells[x][y][z];
                    if (count > bestCount) { best = x; bestCount = count; }
                }
                answers.add(best);
            }
        }
        return answers.stream().mapToInt(Integer::intValue).toArray();
    }
}
