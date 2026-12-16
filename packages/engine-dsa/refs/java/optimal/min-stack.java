import java.util.*;

class Solution {
    public int[] solve(Op[] ops) {
        Deque<int[]> stack = new ArrayDeque<>();
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            switch (op.name) {
                case "push": {
                    int min = stack.isEmpty() ? op.x : Math.min(op.x, stack.peek()[1]);
                    stack.push(new int[]{op.x, min});
                    break;
                }
                case "pop":
                    stack.pop();
                    break;
                case "top":
                    out.add(stack.peek()[0]);
                    break;
                default:
                    out.add(stack.peek()[1]);
            }
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
