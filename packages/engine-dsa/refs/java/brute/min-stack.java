import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        List<Integer> stack = new ArrayList<>();
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.name.equals("push")) {
                stack.add(op.x);
            } else if (op.name.equals("pop")) {
                stack.remove(stack.size() - 1);
            } else if (op.name.equals("top")) {
                out.add(stack.get(stack.size() - 1));
            } else {
                int min = stack.get(0);
                for (int k = 1; k < stack.size(); k++) if (stack.get(k) < min) min = stack.get(k);
                out.add(min);
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
