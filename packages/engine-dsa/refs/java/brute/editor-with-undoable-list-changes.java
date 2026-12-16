import java.util.*;

class Solution {
    public String[] solve(Op[] ops) {
        List<Integer> list = new ArrayList<>();
        Deque<List<Integer>> saved = new ArrayDeque<>();
        String[] out = new String[ops.length];
        for (int k = 0; k < ops.length; k++) {
            Op op = ops[k];
            if (op.op.equals("INSERT")) {
                int i = op.a1;
                if (i < 0 || i > list.size()) out[k] = "INVALID";
                else {
                    saved.push(new ArrayList<>(list));
                    list.add(i, op.a2);
                    out[k] = "";
                }
            } else if (op.op.equals("DELETE")) {
                int i = op.a1;
                if (i < 0 || i >= list.size()) out[k] = "INVALID";
                else {
                    saved.push(new ArrayList<>(list));
                    list.remove(i);
                    out[k] = "";
                }
            } else if (op.op.equals("UNDO")) {
                if (saved.isEmpty()) out[k] = "EMPTY HISTORY";
                else {
                    list = saved.pop();
                    out[k] = "";
                }
            } else {
                StringBuilder sb = new StringBuilder();
                for (int v : list) {
                    if (sb.length() > 0) sb.append(' ');
                    sb.append(v);
                }
                out[k] = sb.toString();
            }
        }
        return out;
    }
}
