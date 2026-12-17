// Generated from docs/content/02_events.md §2; do not edit by hand.
export type RandomEventContentEffect = Readonly<{
  gold?: number; food?: number; population?: number; fort?: number; soldiers?: number;
}>;

export type RandomEventContentChoice = Readonly<{ label: string; effect: RandomEventContentEffect }>;

export type RandomEventContent = Readonly<{
  title: string;
  months: readonly number[] | null;
  weight: number;
  choices: readonly [RandomEventContentChoice, RandomEventContentChoice];
}>;

export const randomEventContent = [
  {
    "title": "春旱",
    "months": [
      2,
      3,
      4,
      5
    ],
    "weight": 8,
    "choices": [
      {
        "label": "开仓赈济",
        "effect": {
          "gold": -120,
          "food": -280,
          "population": 120
        }
      },
      {
        "label": "保粮待秋",
        "effect": {
          "food": 120,
          "population": -260,
          "fort": -4
        }
      }
    ]
  },
  {
    "title": "蝗虫过境",
    "months": [
      5,
      6,
      7,
      8
    ],
    "weight": 7,
    "choices": [
      {
        "label": "组织灭蝗",
        "effect": {
          "gold": -100,
          "food": -180,
          "population": 80
        }
      },
      {
        "label": "放弃抢救",
        "effect": {
          "food": -320,
          "population": -200
        }
      }
    ]
  },
  {
    "title": "秋收顺遂",
    "months": [
      9,
      10
    ],
    "weight": 6,
    "choices": [
      {
        "label": "入官仓",
        "effect": {
          "food": 420
        }
      },
      {
        "label": "犒赏军民",
        "effect": {
          "food": 240,
          "soldiers": 120,
          "gold": -80
        }
      }
    ]
  },
  {
    "title": "商旅复至",
    "months": null,
    "weight": 6,
    "choices": [
      {
        "label": "减税通商",
        "effect": {
          "gold": 260,
          "food": 80
        }
      },
      {
        "label": "加税敛财",
        "effect": {
          "gold": 360,
          "population": -120
        }
      }
    ]
  },
  {
    "title": "仓粮受潮",
    "months": [
      6,
      7,
      8,
      9
    ],
    "weight": 6,
    "choices": [
      {
        "label": "紧急翻晒",
        "effect": {
          "gold": -70,
          "food": -120
        }
      },
      {
        "label": "就地折卖",
        "effect": {
          "gold": 90,
          "food": -220
        }
      }
    ]
  },
  {
    "title": "江水泛涨",
    "months": [
      6,
      7,
      8
    ],
    "weight": 5,
    "choices": [
      {
        "label": "修堤抢险",
        "effect": {
          "gold": -160,
          "fort": 6,
          "population": 60
        }
      },
      {
        "label": "抽兵自保",
        "effect": {
          "soldiers": -180,
          "population": -180,
          "food": 80
        }
      }
    ]
  },
  {
    "title": "粮价上涨",
    "months": null,
    "weight": 7,
    "choices": [
      {
        "label": "平价放粮",
        "effect": {
          "food": -260,
          "population": 140
        }
      },
      {
        "label": "顺价出售",
        "effect": {
          "gold": 240,
          "population": -140
        }
      }
    ]
  },
  {
    "title": "流民来归",
    "months": null,
    "weight": 7,
    "choices": [
      {
        "label": "安置编户",
        "effect": {
          "food": -140,
          "population": 360
        }
      },
      {
        "label": "限额收容",
        "effect": {
          "food": -60,
          "population": 140
        }
      }
    ]
  },
  {
    "title": "屯田建言",
    "months": [
      2,
      3,
      4
    ],
    "weight": 5,
    "choices": [
      {
        "label": "批准垦殖",
        "effect": {
          "gold": -120,
          "population": 180,
          "food": 140
        }
      },
      {
        "label": "拒绝动员",
        "effect": {
          "gold": 20,
          "food": -80
        }
      }
    ]
  },
  {
    "title": "义仓开仓",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "官府补贴",
        "effect": {
          "gold": -140,
          "food": 220,
          "population": 100
        }
      },
      {
        "label": "民间自理",
        "effect": {
          "gold": 40,
          "population": -160
        }
      }
    ]
  },
  {
    "title": "士族输粮",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "允其特权",
        "effect": {
          "food": 320,
          "gold": -90
        }
      },
      {
        "label": "现金收购",
        "effect": {
          "food": 200,
          "gold": -160
        }
      }
    ]
  },
  {
    "title": "名士过境",
    "months": null,
    "weight": 4,
    "choices": [
      {
        "label": "厚礼延揽",
        "effect": {
          "gold": -180,
          "population": 160
        }
      },
      {
        "label": "礼节接待",
        "effect": {
          "gold": -60,
          "population": 60
        }
      }
    ]
  },
  {
    "title": "道路修治",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "官修主道",
        "effect": {
          "gold": -220,
          "fort": 5
        }
      },
      {
        "label": "暂缓修缮",
        "effect": {
          "gold": 40,
          "fort": -5
        }
      }
    ]
  },
  {
    "title": "清点官仓",
    "months": null,
    "weight": 4,
    "choices": [
      {
        "label": "严查追缴",
        "effect": {
          "gold": 180,
          "food": 140,
          "population": -80
        }
      },
      {
        "label": "宽免旧欠",
        "effect": {
          "population": 80,
          "gold": -70
        }
      }
    ]
  },
  {
    "title": "平价粜粮",
    "months": [
      7,
      8,
      9,
      10,
      11
    ],
    "weight": 6,
    "choices": [
      {
        "label": "大规模平粜",
        "effect": {
          "food": -340,
          "population": 220
        }
      },
      {
        "label": "小规模平粜",
        "effect": {
          "food": -180,
          "population": 100
        }
      }
    ]
  },
  {
    "title": "夜袭粮车",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "追剿贼众",
        "effect": {
          "soldiers": -160,
          "food": 160
        }
      },
      {
        "label": "封锁关卡",
        "effect": {
          "gold": -120,
          "food": 60
        }
      }
    ]
  },
  {
    "title": "军士逃亡",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "加饷稳军",
        "effect": {
          "gold": -170,
          "soldiers": 120
        }
      },
      {
        "label": "严刑整肃",
        "effect": {
          "soldiers": -220,
          "fort": 4
        }
      }
    ]
  },
  {
    "title": "盗匪截路",
    "months": null,
    "weight": 6,
    "choices": [
      {
        "label": "出兵清剿",
        "effect": {
          "soldiers": -120,
          "gold": 80,
          "population": 60
        }
      },
      {
        "label": "招安分流",
        "effect": {
          "gold": -110,
          "population": 140
        }
      }
    ]
  },
  {
    "title": "边境烽火",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "增筑壁垒",
        "effect": {
          "gold": -180,
          "fort": 8,
          "soldiers": -80
        }
      },
      {
        "label": "集中机动",
        "effect": {
          "soldiers": 160,
          "fort": -4
        }
      }
    ]
  },
  {
    "title": "守军请赏",
    "months": null,
    "weight": 6,
    "choices": [
      {
        "label": "发放军赏",
        "effect": {
          "gold": -150,
          "soldiers": 140
        }
      },
      {
        "label": "以战代赏",
        "effect": {
          "gold": 30,
          "soldiers": -180
        }
      }
    ]
  },
  {
    "title": "流民安置争议",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "官府统筹",
        "effect": {
          "gold": -130,
          "population": 220
        }
      },
      {
        "label": "交由乡里",
        "effect": {
          "gold": -40,
          "population": 80,
          "fort": -3
        }
      }
    ]
  },
  {
    "title": "市集争执",
    "months": null,
    "weight": 6,
    "choices": [
      {
        "label": "官断平议",
        "effect": {
          "gold": -60,
          "population": 100
        }
      },
      {
        "label": "偏袒税户",
        "effect": {
          "gold": 110,
          "population": -140
        }
      }
    ]
  },
  {
    "title": "时疫流行",
    "months": [
      3,
      4,
      5,
      6
    ],
    "weight": 5,
    "choices": [
      {
        "label": "设医施药",
        "effect": {
          "gold": -220,
          "population": -120
        }
      },
      {
        "label": "封闭隔离",
        "effect": {
          "soldiers": -120,
          "population": -220,
          "fort": 3
        }
      }
    ]
  },
  {
    "title": "坊市失火",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "官修赈恤",
        "effect": {
          "gold": -200,
          "population": 80,
          "fort": 2
        }
      },
      {
        "label": "民修自救",
        "effect": {
          "gold": -60,
          "population": -120
        }
      }
    ]
  },
  {
    "title": "山道塌方",
    "months": [
      5,
      6,
      7,
      8,
      9
    ],
    "weight": 4,
    "choices": [
      {
        "label": "抢修栈道",
        "effect": {
          "gold": -170,
          "fort": 4
        }
      },
      {
        "label": "绕行待修",
        "effect": {
          "soldiers": -140,
          "gold": -40
        }
      }
    ]
  },
  {
    "title": "乡里民变",
    "months": null,
    "weight": 5,
    "choices": [
      {
        "label": "开仓抚辑",
        "effect": {
          "gold": -200,
          "food": -280,
          "population": 120
        }
      },
      {
        "label": "发兵弹压",
        "effect": {
          "soldiers": -160,
          "fort": 4,
          "population": -80
        }
      }
    ]
  },
  {
    "title": "流民啸聚",
    "months": null,
    "weight": 6,
    "choices": [
      {
        "label": "赈济编户",
        "effect": {
          "food": -320,
          "population": 220
        }
      },
      {
        "label": "闭境自守",
        "effect": {
          "gold": 240,
          "population": -140,
          "soldiers": -80
        }
      }
    ]
  },
  {
    "title": "土寇作乱",
    "months": null,
    "weight": 4,
    "choices": [
      {
        "label": "招安收编",
        "effect": {
          "food": -180,
          "soldiers": 120,
          "population": 100
        }
      },
      {
        "label": "据城固守",
        "effect": {
          "fort": 6,
          "soldiers": -120,
          "population": -60
        }
      }
    ]
  }
] as const satisfies readonly RandomEventContent[];
