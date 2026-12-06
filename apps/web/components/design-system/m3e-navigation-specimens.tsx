"use client";

import { useState } from "react";

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/m3e/accordion";
import { Button } from "@workspace/ui/components/m3e/button";
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuTrigger,
} from "@workspace/ui/components/m3e/context-menu";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/m3e/dropdown-menu";
import { Icon } from "@workspace/ui/components/m3e/icon";
import { Item, ItemContent, ItemDescription, ItemTitle } from "@workspace/ui/components/m3e/item";
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarTrigger,
} from "@workspace/ui/components/m3e/menubar";
import {
  NavigationBar,
  NavigationBarItem,
  NavigationRail,
  NavigationRailItem,
} from "@workspace/ui/components/m3e/navigation";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from "@workspace/ui/components/m3e/navigation-menu";
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
} from "@workspace/ui/components/m3e/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@workspace/ui/components/m3e/tabs";
import { Typography } from "@workspace/ui/components/m3e/typography";

import {
  itemAppearances,
  itemSizes,
  sidebarButtonSizes,
  tabAppearances,
} from "@/data/static/m3e-control-gallery";

import { sampleSelection, Specimen, SpecimenGroup } from "./m3e-control-specimen";

const itemIcon = <Icon name="restaurant" />;
const orderIcon = <Icon name="receipt_long" />;

function NavDestinations({ rail }: { rail?: boolean }) {
  const [active, setActive] = useState("Menu");
  const Entry = rail ? NavigationRailItem : NavigationBarItem;
  return (
    <>
      <Entry
        icon="restaurant"
        label="Menu"
        active={active === "Menu"}
        onClick={() => {
          if (active !== "Menu") sampleSelection();
          setActive("Menu");
        }}
      />
      <Entry
        icon="receipt_long"
        label="Orders"
        active={active === "Orders"}
        onClick={() => {
          if (active !== "Orders") sampleSelection();
          setActive("Orders");
        }}
      />
    </>
  );
}

function TabsExample({
  variant,
  size = "default",
  orientation = "horizontal",
}: {
  variant: (typeof tabAppearances)[number];
  size?: (typeof sidebarButtonSizes)[number];
  orientation?: "horizontal" | "vertical";
}) {
  return (
    <Tabs
      className="w-full min-w-0"
      orientation={orientation}
      defaultValue="menu"
      onValueChange={sampleSelection}
    >
      <TabsList
        aria-label={`Menu sections, ${variant}, ${size}, ${orientation}`}
        variant={variant}
        size={size}
      >
        <TabsTrigger value="menu">Menu</TabsTrigger>
        <TabsTrigger value="prices">Prices</TabsTrigger>
      </TabsList>
      <TabsContent value="menu">
        <Typography className="p-2" variant="Caption" tone="muted">
          Dish names and descriptions
        </Typography>
      </TabsContent>
      <TabsContent value="prices">
        <Typography className="p-2" variant="Caption" tone="muted">
          Prices by dish
        </Typography>
      </TabsContent>
    </Tabs>
  );
}

function RowExample({
  size = "default",
  variant = "default",
}: {
  size?: (typeof itemSizes)[number];
  variant?: (typeof itemAppearances)[number];
}) {
  const [selected, setSelected] = useState(false);
  return (
    <Item
      size={size}
      variant={variant}
      render={<button type="button" />}
      aria-pressed={selected}
      data-selected={selected || undefined}
      onClick={() => {
        sampleSelection();
        setSelected(!selected);
      }}
    >
      {itemIcon}
      <ItemContent>
        <ItemTitle>Mushroom pasta</ItemTitle>
        <ItemDescription>Available today</ItemDescription>
      </ItemContent>
    </Item>
  );
}

export function M3eNavigationSpecimens() {
  return (
    <>
      <SpecimenGroup title="Menus" wide>
        <Specimen name="DropdownMenuItem" note="Items use the shared default height.">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outlined" />}>
              Menu actions
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuItem onClick={sampleSelection}>
                <Icon name="edit" />
                Edit dish
              </DropdownMenuItem>
              <DropdownMenuCheckboxItem onCheckedChange={sampleSelection}>
                Show sold-out items
              </DropdownMenuCheckboxItem>
              <DropdownMenuRadioGroup defaultValue="name" onValueChange={sampleSelection}>
                <DropdownMenuRadioItem value="name">Sort by name</DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="price">Sort by price</DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
              <DropdownMenuItem variant="destructive" disabled>
                Remove dish
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </Specimen>
        <Specimen
          name="ContextMenuItem"
          note="Right-click or press Shift+F10. Items use the shared default height."
        >
          <ContextMenu>
            <ContextMenuTrigger render={<Button variant="outlined" />}>
              Dish context menu
            </ContextMenuTrigger>
            <ContextMenuContent>
              <ContextMenuItem onClick={sampleSelection}>
                <Icon name="edit" />
                Edit dish
              </ContextMenuItem>
              <ContextMenuCheckboxItem onCheckedChange={sampleSelection}>
                Show sold-out items
              </ContextMenuCheckboxItem>
              <ContextMenuRadioGroup defaultValue="name" onValueChange={sampleSelection}>
                <ContextMenuRadioItem value="name">Sort by name</ContextMenuRadioItem>
                <ContextMenuRadioItem value="price">Sort by price</ContextMenuRadioItem>
              </ContextMenuRadioGroup>
            </ContextMenuContent>
          </ContextMenu>
        </Specimen>
        <Specimen
          name="MenubarTrigger"
          measure='[data-slot="menubar-trigger"]'
          note="Open the menu to try MenubarItem."
        >
          <Menubar aria-label="Menu tools">
            <MenubarMenu>
              <MenubarTrigger>Menu</MenubarTrigger>
              <MenubarContent>
                <MenubarItem onClick={sampleSelection}>Edit menu</MenubarItem>
                <MenubarCheckboxItem onCheckedChange={sampleSelection}>
                  Show sold-out items
                </MenubarCheckboxItem>
                <MenubarRadioGroup defaultValue="name" onValueChange={sampleSelection}>
                  <MenubarRadioItem value="name">Sort by name</MenubarRadioItem>
                  <MenubarRadioItem value="price">Sort by price</MenubarRadioItem>
                </MenubarRadioGroup>
              </MenubarContent>
            </MenubarMenu>
          </Menubar>
        </Specimen>
        <Specimen name="NavigationMenuTrigger" measure='[data-slot="navigation-menu-trigger"]'>
          <NavigationMenu aria-label="Menu resources">
            <NavigationMenuList>
              <NavigationMenuItem>
                <NavigationMenuTrigger>Resources</NavigationMenuTrigger>
                <NavigationMenuContent>
                  <NavigationMenuLink href="/design-system/m3e/inputs" onClick={sampleSelection}>
                    Form fields
                  </NavigationMenuLink>
                  <NavigationMenuLink href="/design-system/m3e/labels" onClick={sampleSelection}>
                    Feedback
                  </NavigationMenuLink>
                </NavigationMenuContent>
              </NavigationMenuItem>
            </NavigationMenuList>
          </NavigationMenu>
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="Tabs" wide>
        {tabAppearances.map((variant) => (
          <Specimen
            key={variant}
            name={`Tabs · ${variant}`}
            measure='[data-slot="tabs-trigger"]'
            note="Triggers use the shared default height."
          >
            <TabsExample variant={variant} />
          </Specimen>
        ))}
        {sidebarButtonSizes.map((size) => (
          <Specimen
            key={size}
            name={`Tabs · segmented · ${size}`}
            measure='[data-slot="tabs-trigger"]'
          >
            <TabsExample variant="segmented" size={size} />
          </Specimen>
        ))}
        <Specimen name="Tabs · vertical" measure='[data-slot="tabs-trigger"]'>
          <TabsExample variant="primary" orientation="vertical" />
        </Specimen>
        <Specimen name="Tabs · segmented · vertical sm" measure='[data-slot="tabs-trigger"]'>
          <TabsExample variant="segmented" size="sm" orientation="vertical" />
        </Specimen>
      </SpecimenGroup>
      <SpecimenGroup title="Navigation bars and rails" wide>
        {(["vertical", "horizontal"] as const).flatMap((layout) =>
          (["default", "tall"] as const).map((height) => (
            <Specimen key={`${layout}-${height}`} name={`NavigationBar · ${height} · ${layout}`}>
              <NavigationBar
                layout={layout}
                height={height}
                elevated={height === "tall"}
                aria-label={`Sample navigation, ${layout}, ${height}`}
              >
                <NavDestinations />
              </NavigationBar>
            </Specimen>
          )),
        )}
        <Specimen name="NavigationRail · collapsed" measure='[data-slot="nav-item"]'>
          <NavigationRail aria-label="Collapsed navigation rail">
            <NavDestinations rail />
          </NavigationRail>
        </Specimen>
        <Specimen name="NavigationRail · narrow" measure='[data-slot="nav-item"]'>
          <NavigationRail narrow aria-label="Narrow navigation rail">
            <NavDestinations rail />
          </NavigationRail>
        </Specimen>
        <Specimen name="NavigationRail · expanded" measure='[data-slot="nav-item"]'>
          <NavigationRail expanded aria-label="Expanded navigation rail">
            <NavDestinations rail />
          </NavigationRail>
        </Specimen>
        <Specimen name="NavigationRail · expanded compact" measure='[data-slot="nav-item"]'>
          <NavigationRail expanded compact aria-label="Compact expanded navigation rail">
            <NavDestinations rail />
          </NavigationRail>
        </Specimen>
      </SpecimenGroup>
      <SidebarProvider className="min-h-0 max-w-full min-w-0 flex-col" isMobile={false}>
        <SpecimenGroup title="Sidebar menu buttons" wide>
          {sidebarButtonSizes.flatMap((size) =>
            (["default", "outline"] as const).map((variant) => (
              <Specimen
                key={`${size}-${variant}`}
                name={`SidebarMenuButton · ${size} · ${variant}`}
                measure='[data-slot="sidebar-menu-button"]'
              >
                <SidebarMenu>
                  <SidebarMenuItem>
                    <SidebarMenuButton
                      size={size}
                      variant={variant}
                      isActive={variant === "default"}
                      onClick={sampleSelection}
                    >
                      {itemIcon}
                      <span>Menu</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </SidebarMenu>
              </Specimen>
            )),
          )}
          <Specimen
            name="SidebarMenuButton · collapsed"
            measure='[data-slot="sidebar-menu-button"]'
            scanWidth
          >
            <div className="group w-fit" data-collapsible="icon">
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton aria-label="Menu" onClick={sampleSelection}>
                    {itemIcon}
                    <span>Menu</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </div>
          </Specimen>
          {(["sm", "md"] as const).map((size) => (
            <Specimen
              key={size}
              name={`SidebarMenuSubButton · ${size}`}
              measure='[data-slot="sidebar-menu-sub-button"]'
            >
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuSub>
                    <SidebarMenuSubItem>
                      <SidebarMenuSubButton
                        size={size}
                        href="/design-system/m3e/inputs"
                        onClick={sampleSelection}
                      >
                        {orderIcon}
                        <span>Form fields</span>
                      </SidebarMenuSubButton>
                    </SidebarMenuSubItem>
                  </SidebarMenuSub>
                </SidebarMenuItem>
              </SidebarMenu>
            </Specimen>
          ))}
        </SpecimenGroup>
      </SidebarProvider>
      <SpecimenGroup title="Variants and interactions" wide>
        <Specimen name="AccordionTrigger" measure='[data-slot="accordion-trigger"]'>
          <Accordion className="w-full" onValueChange={sampleSelection}>
            <AccordionItem value="availability">
              <AccordionTrigger>Availability</AccordionTrigger>
              <AccordionContent>
                <Typography variant="B2">Available throughout service.</Typography>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </Specimen>
        {itemSizes.map((size) => (
          <Specimen key={size} name={`Item · ${size}`}>
            <RowExample size={size} />
          </Specimen>
        ))}
        {itemAppearances
          .filter((variant) => variant !== "default")
          .map((variant) => (
            <Specimen key={variant} name={`Item · ${variant}`}>
              <RowExample variant={variant} />
            </Specimen>
          ))}
      </SpecimenGroup>
    </>
  );
}
