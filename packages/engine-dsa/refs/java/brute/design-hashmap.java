import java.util.*;

class MyHashMap {
    private final ArrayList<int[]> pairs = new ArrayList<>();

    void put(int key, int value) {
        for (int[] pair : pairs) {
            if (pair[0] == key) { pair[1] = value; return; }
        }
        pairs.add(new int[]{key, value});
    }

    int get(int key) {
        for (int[] pair : pairs) if (pair[0] == key) return pair[1];
        return -1;
    }

    void remove(int key) {
        for (int i = 0; i < pairs.size(); i++) {
            if (pairs.get(i)[0] == key) { pairs.remove(i); return; }
        }
    }
}

class Solution {
    public int[] solve(Op[] ops) {
        MyHashMap map = new MyHashMap();
        List<Integer> out = new ArrayList<>();
        for (Op op : ops) {
            if (op.op.equals("put")) map.put(op.a1, op.a2);
            else if (op.op.equals("get")) out.add(map.get(op.a1));
            else map.remove(op.a1);
        }
        int[] res = new int[out.size()];
        for (int i = 0; i < res.length; i++) res[i] = out.get(i);
        return res;
    }
}
