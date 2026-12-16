import java.util.*;

class Solution {
    private int active, deepest;
    private final List<String> logs = new ArrayList<>();

    private void visit(int u, int depth, int[][] children) {
        if (u == -1) return;
        active++;
        deepest = Math.max(deepest, active);
        logs.add("ENTER " + u + " " + depth);
        visit(children[u][0], depth + 1, children);
        visit(children[u][1], depth + 1, children);
        logs.add("EXIT " + u + " " + depth);
        active--;
    }

    public String[] solve(int root, int[][] children) {
        logs.clear();
        active = 0;
        deepest = 0;
        visit(root, 0, children);
        logs.add("DEPTH " + deepest);
        return logs.toArray(new String[0]);
    }
}
